import "dotenv/config";
import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import { createClient } from "@supabase/supabase-js";
import { PrismaClient } from "@prisma/client";
import sanitize from "sanitize-html";
import { schema, sample, type Site, type Entry } from "../../../shared/model";
import fs from "node:fs/promises";
import { randomUUID } from "node:crypto";
const env = process.env;
const demo =
  env.LOCAL_DEMO === "true" &&
  !env.VERCEL &&
  !env.CONTAINER &&
  env.NODE_ENV !== "production" &&
  env.DATABASE_URL?.startsWith(
    "postgresql://postgres:localportfolio@127.0.0.1:55437/portfolio",
  );
const origin = demo
  ? "http://localhost:3001"
  : env.ADMIN_ORIGIN || "http://localhost:3001";
const supa =
  !demo && env.SUPABASE_URL && env.SUPABASE_SECRET_KEY
    ? createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;
const bucket = supa?.storage.from("portfolio");
const db = new PrismaClient();
const app = express();
app.use(cors({ origin }), express.json({ limit: "3mb" }));
const clean = (s: string) =>
  sanitize(s, {
    allowedTags: [
      "p",
      "br",
      "h2",
      "h3",
      "h4",
      "ul",
      "ol",
      "li",
      "strong",
      "em",
      "u",
      "s",
      "pre",
      "code",
      "a",
      "blockquote",
      "img",
      "hr",
    ],
    allowedAttributes: { img: ["src", "alt"], a: ["href"] },
    allowedSchemes: ["https", "http"],
    allowProtocolRelative: false,
  });
async function read(admin = false): Promise<Site> {
  const data = await db.portfolio.findUnique({
    where: { id: 1 },
    include: {
      entries: {
        where: admin ? {} : { published: true },
        orderBy: { position: "asc" },
      },
    },
  });
  if (!data)
    return demo
      ? sample
      : {
          ...sample,
          entries: [],
          profile: { ...sample.profile, bio: { th: "", en: "" }, skills: [] },
        };
  const entries = data.entries.map(({ id, kind, published, content }) => ({
    ...(content as Entry),
    id,
    kind: kind as Entry["kind"],
    published,
  }));
  const site = schema.parse({
    ...(data.settings as object),
    revision: data.revision,
    entries,
  });
  if (!admin) {
    site.entries = entries.filter((e) =>
      site.sections.some((s) => s.key === e.kind && s.visible),
    );
    const ids = new Set(site.entries.map((e) => e.id));
    for (const e of site.entries)
      e.related = e.related.filter((id) => ids.has(id));
    if (!site.sections.find((s) => s.key === "contact")?.visible)
      Object.assign(site.profile, {
        email: "",
        social: "",
        contactMessage: { th: "", en: "" },
      });
    if (!site.sections.find((s) => s.key === "about")?.visible)
      Object.assign(site.profile, {
        about: { th: "", en: "" },
        aboutPhoto: "",
        timeline: [],
        education: { th: "", en: "" },
        skills: [],
      });
  }
  return site;
}
app.get("/site", async (_, res) => res.json(await read()));
app.get("/projects", async (_, res) =>
  res.json((await read()).entries.filter((x) => x.kind === "projects")),
);
app.get("/profile", async (_, res) => res.json((await read()).profile));
app.get("/categories", async (_, res) => res.json((await read()).categories));
app.use("/admin", async (req, res, next) => {
  res.set("Cache-Control", "no-store");
  const auth = req.get("Authorization");
  if (
    demo &&
    req.hostname === "localhost" &&
    req.get("origin") === origin &&
    auth === "Bearer local-demo"
  )
    return next();
  if (!supa || !auth?.startsWith("Bearer ") || !env.ADMIN_USER_ID)
    return res.status(401).json({ error: "Login required" });
  const {
    data: { user },
    error,
  } = await supa.auth.getUser(auth.slice(7));
  if (
    error ||
    !user ||
    user.id !== env.ADMIN_USER_ID ||
    user.app_metadata.provider !== "google"
  )
    return res.status(403).json({ error: "Admin only" });
  next();
});
app.get("/admin/site", async (_, res) => res.json(await read(true)));
app.put("/admin/site", async (req, res) => {
  const check = schema.safeParse(req.body);
  if (!check.success)
    return res.status(422).json({
      error: check.error.issues
        .map((i) => i.path.join(".") + " " + i.message)
        .join(", "),
    });
  const { revision, entries, ...settings } = check.data;
  const rows = entries.map(({ id, kind, published, ...content }, position) => {
    for (const l of ["th", "en"] as const)
      content.body[l] = clean(content.body[l]);
    return { id, kind, published, content, position, portfolioId: 1 };
  });
  const ok = await db.$transaction(async (tx) => {
    if (!revision) await tx.portfolio.create({ data: { id: 1, settings } });
    else if (
      !(
        await tx.portfolio.updateMany({
          where: { id: 1, revision },
          data: { revision: { increment: 1 }, settings },
        })
      ).count
    )
      return false;
    await tx.entry.deleteMany({ where: { portfolioId: 1 } });
    if (rows.length) await tx.entry.createMany({ data: rows });
    return true;
  });
  if (!ok) return res.status(409).json({ error: "ข้อมูลเปลี่ยนแล้ว กรุณาโหลดใหม่" });
  res.json(await read(true));
});
const filePattern = /^[a-f0-9-]{36}\.(png|jpg|webp|pdf)$/;
function publicURL(name: string) {
  return demo
    ? "http://localhost:3002/media/" + name
    : bucket!.getPublicUrl(name).data.publicUrl;
}
app.get("/admin/media", async (req, res) => {
  const offset = Math.max(
    0,
    Number.parseInt(String(req.query.offset), 10) || 0,
  );
  let names: string[];
  if (demo) {
    await fs.mkdir(".local", { recursive: true });
    names = (await fs.readdir(".local")).sort().slice(offset, offset + 50);
  } else {
    if (!bucket) return res.sendStatus(503);
    const { data, error } = await bucket.list("", {
      limit: 50,
      offset,
      sortBy: { column: "created_at", order: "desc" },
    });
    if (error) throw error;
    names = data.map((f) => f.name);
  }
  res.json({
    more: names.length === 50,
    files: names
      .filter((n) => filePattern.test(n))
      .map((name) => ({ name, url: publicURL(name) })),
  });
});
app.delete("/admin/media/:name", async (req, res) => {
  const name = req.params.name;
  if (!filePattern.test(name)) return res.sendStatus(400);
  if (JSON.stringify(await read(true)).includes(publicURL(name)))
    return res.status(409).json({ error: "ไฟล์นี้ยังถูกใช้งานอยู่" });
  if (demo) await fs.unlink(".local/" + name);
  else {
    if (!bucket) return res.sendStatus(503);
    const { error } = await bucket.remove([name]);
    if (error) throw error;
  }
  res.sendStatus(204);
});
const formats: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "application/pdf": "pdf",
};
if (demo)
  app.use(
    "/media",
    express.static(".local", {
      setHeaders: (r) => r.setHeader("X-Content-Type-Options", "nosniff"),
    }),
  );
app.post("/admin/upload", async (req, res) => {
  const ext = formats[req.body?.type];
  if (
    !Object.hasOwn(formats, req.body?.type) ||
    !Number.isInteger(req.body.size) ||
    req.body.size < 1 ||
    req.body.size > 10000000
  )
    return res.status(422).json({ error: "PNG, JPEG, WebP or PDF ≤ 10 MB" });
  const path = randomUUID() + "." + ext;
  if (demo)
    return res.json({ url: "http://localhost:3002/media/" + path, path });
  if (!bucket) return res.sendStatus(503);
  const { data, error } = await bucket.createSignedUploadUrl(path);
  if (error) throw error;
  res.json({
    path,
    token: data.token,
    url: bucket.getPublicUrl(path).data.publicUrl,
  });
});
if (demo)
  app.put(
    "/admin/local/:path",
    express.raw({ type: Object.keys(formats), limit: 10000000 }),
    async (req, res) => {
      const path = String(req.params.path);
      if (
        !/^[a-f0-9-]{36}\.(png|jpg|webp|pdf)$/.test(path) ||
        !Buffer.isBuffer(req.body) ||
        !path.endsWith("." + formats[req.get("content-type") || ""])
      )
        return res.sendStatus(400);
      await fs.mkdir(".local", { recursive: true });
      await fs.writeFile(".local/" + path, req.body, { flag: "wx" });
      res.sendStatus(201);
    },
  );
app.use(((err, req, res, next) => {
  const status = err.code === "P2002" ? 409 : err.status || 500;
  console.error("API error", err.code || status);
  res.status(status).json({
    error:
      status === 409
        ? "ข้อมูลเปลี่ยนแล้ว กรุณาโหลดใหม่"
        : "Request failed (" + status + ")",
  });
}) as ErrorRequestHandler);
export default app;
