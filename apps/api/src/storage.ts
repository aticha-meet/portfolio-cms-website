import type { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import express from "express";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Site } from "../../../shared/model";

export const formats: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "application/pdf": "pdf",
};
export const maxSize = 10_000_000;
const pattern =
  /^[a-f0-9-]{36}(?:_[\p{L}\p{M}\p{N} _-]{1,150})?\.(png|jpg|webp|pdf)$/u;
const folders = [
  "profile",
  "experience",
  "projects",
  "activities",
  "gallery",
  "resumes",
];
const objectKey = String.raw`(?:(?:(?:profile|experience|projects|activities|gallery|resumes)/)?[a-f0-9-]{36}(?:_[A-Za-z0-9_-]{1,150})?\.(?:png|jpg|webp|pdf)|profile/profile\.webp|projects/[012]\.webp)`;
const validPath = new RegExp("^" + objectKey + "$");
const pageSize = 50;
const ttl = 3600;
const localUrl = (name: string) =>
  "http://localhost:3002/media/" + encodeURIComponent(name);
function objectName(name: string, ext: string, local: boolean) {
  const stem = Array.from(
    name
      .replace(/\.[^.]*$/, "")
      .replace(/[^\p{L}\p{M}\p{N} _-]/gu, "-")
      .trim(),
  )
    .slice(0, 36)
    .join("");
  // Use ASCII-only object keys on Supabase while preserving Thai labels.
  const base = local ? stem : Buffer.from(stem).toString("base64url");
  return randomUUID() + (base ? "_" + base : "") + "." + ext;
}
function displayName(name: string, local: boolean) {
  if (name[36] !== "_") return name;
  const [stem, ext] = name.slice(37).split(".");
  return (local ? stem : Buffer.from(stem, "base64url").toString()) + "." + ext;
}

// Store stable private references in Postgres. Sign only the subset returned to the viewer.
export function privateMedia(url: string, bucket: string) {
  if (!/^[a-z0-9_-]+$/.test(bucket)) throw Error("Invalid bucket");
  const root = new URL("/storage/v1/object/", url).href;
  const prefix = root + "authenticated/" + bucket + "/";
  const signed = root + "sign/" + bucket + "/";
  const key = "(" + objectKey + ")";
  const escape = (x: string) => x.replace(/[.*+?^$()|[\]\\]/g, "\\$&");
  const signature = new RegExp(
    escape(signed) + key + "\\?token=[A-Za-z0-9_.-]+",
    "g",
  );
  const reference = new RegExp(escape(prefix) + key, "g");
  function normalize<T>(value: T): T {
    if (!value) return value;
    return JSON.parse(
      JSON.stringify(value).replace(signature, (_, name) => prefix + name),
    );
  }
  async function resolve<T>(
    value: T,
    sign: (names: string[]) => Promise<Map<string, string>>,
  ): Promise<T> {
    const json = JSON.stringify(value);
    const paths = [
      ...new Set(Array.from(json.matchAll(reference), (m) => m[1])),
    ];
    if (!paths.length) return value;
    const urls = await sign(paths);
    return JSON.parse(
      json.replace(reference, (match, name) => urls.get(name) ?? match),
    );
  }
  return { normalize, resolve, reference: (name: string) => prefix + name };
}

export function storage(
  db: PrismaClient,
  local: boolean,
  supa: SupabaseClient | null,
  read: () => Promise<Site>,
) {
  const bucketName = process.env.SUPABASE_BUCKET || "portfolio";
  const bucket = supa?.storage.from(bucketName);
  const media = privateMedia(
    process.env.SUPABASE_URL || "http://localhost",
    bucketName,
  );
  const normalize = <T>(input: T) => (local ? input : media.normalize(input));
  async function sign(names: string[]) {
    const links = new Map<string, string>();
    if (!names.length) return links;
    if (!bucket) throw Error("Storage unavailable");
    for (let i = 0; i < names.length; i += 100) {
      const { data, error } = await bucket.createSignedUrls(
        names.slice(i, i + 100),
        ttl,
      );
      if (error) throw error;
      for (const file of data)
        if (file.signedUrl && file.path) links.set(file.path, file.signedUrl);
    }
    return links;
  }
  const present = async (site: Site) =>
    local ? site : media.resolve(site, sign);
  const router = express.Router();
  async function register(path: string, size: number, mime: string) {
    const url = local ? localUrl(path) : media.reference(path);
    const file = path.split("/").pop()!;
    const data = { url, path, name: displayName(file, local), size, mime };
    await db.media.upsert({ where: { url }, create: data, update: data });
  }
  router.get("/media", async (req, res) => {
    const offset = Math.max(
      0,
      Number.parseInt(String(req.query.offset), 10) || 0,
    );
    const search = String(req.query.search || "").trim();
    const rows = await db.media.findMany({
      where: {
        path: { not: null },
        name: { contains: search, mode: "insensitive" },
      },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: offset,
      take: pageSize + 1,
    });
    const files = rows.slice(0, pageSize);
    const links = local ? null : await sign(files.map((f) => f.path!));
    res.json({
      more: rows.length > pageSize,
      files: files.map((f) => ({
        name: f.path,
        label: f.name,
        size: f.size || 0,
        url: local ? f.url : links!.get(f.path!),
        temporary: !local,
      })),
    });
  });
  router.delete("/media{/:name}", async (req, res) => {
    const path = String(req.params.name || req.query.path || "");
    if (!(local ? pattern : validPath).test(path)) return res.sendStatus(400);
    const url = local ? localUrl(path) : media.reference(path);
    if (JSON.stringify(await read()).includes(url))
      return res.status(409).json({ error: "ไฟล์นี้ยังถูกใช้งานอยู่" });
    if (!local && !bucket) return res.sendStatus(503);
    await db.$transaction(
      async (tx) => {
        // Restrict deletion while any profile or entry references the file.
        await tx.media.delete({ where: { path } });
        if (local) await fs.unlink(".local/" + path);
        else {
          const { error } = await bucket!.remove([path]);
          if (error) throw error;
        }
      },
      { timeout: 20000 },
    );
    res.sendStatus(204);
  });
  router.post("/upload", async (req, res) => {
    const { type, size, name } = req.body || {};
    if (
      !Object.hasOwn(formats, type) ||
      !Number.isInteger(size) ||
      size < 1 ||
      size > maxSize
    )
      return res.status(422).json({ error: "PNG, JPEG, WebP or PDF ≤ 10 MB" });
    const folder =
      type === "application/pdf"
        ? "resumes"
        : folders.includes(req.body.folder)
          ? req.body.folder
          : "gallery";
    const path =
      (local ? "" : folder + "/") +
      objectName(String(name || ""), formats[type], local);
    if (local) return res.json({ url: localUrl(path), path });
    if (!bucket) return res.sendStatus(503);
    const { data, error } = await bucket.createSignedUploadUrl(path);
    if (error) throw error;
    res.json({ path, token: data.token, bucket: bucketName });
  });
  router.post("/media/complete", async (req, res) => {
    const path = String(req.body?.path || "");
    if (!bucket || !validPath.test(path)) return res.sendStatus(400);
    const { data, error } = await bucket.info(path);
    if (error || !data) return res.sendStatus(404);
    const mime = data.contentType || data.metadata?.mimetype || "";
    const size = Number(data.size || data.metadata?.size);
    if (
      !formats[mime] ||
      !path.endsWith("." + formats[mime]) ||
      !size ||
      size > maxSize
    )
      return res.sendStatus(422);
    await register(path, size, mime);
    const url = (await sign([path])).get(path);
    if (!url) return res.sendStatus(404);
    res.json({ url });
  });
  if (local)
    router.put(
      "/local/:path",
      express.raw({ type: Object.keys(formats), limit: maxSize }),
      async (req, res) => {
        const path = String(req.params.path);
        if (
          !pattern.test(path) ||
          !Buffer.isBuffer(req.body) ||
          !path.endsWith("." + formats[req.get("content-type") || ""])
        )
          return res.sendStatus(400);
        await fs.mkdir(".local", { recursive: true });
        await fs.writeFile(".local/" + path, req.body, { flag: "wx" });
        await register(path, req.body.length, req.get("content-type")!);
        res.sendStatus(201);
      },
    );
  return { router, present, normalize };
}
