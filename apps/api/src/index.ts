import { loadSite, commitSite } from "./repository";
import { change } from "../../../shared/changes";
import "dotenv/config";
import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import { createClient } from "@supabase/supabase-js";
import { PrismaClient } from "@prisma/client";
import sanitize from "sanitize-html";
import { sample, type Site, type Entry } from "../../../shared/model";
import { storage } from "./storage";
const env = process.env;
const demo =
  env.LOCAL_DEMO === "true" &&
  !env.VERCEL &&
  !env.CONTAINER &&
  env.NODE_ENV !== "production" &&
  env.DATABASE_URL?.startsWith(
    "postgresql://postgres:localportfolio@127.0.0.1:55437/portfolio",
  );
const origin = env.LOCAL_DEMO
  ? demo
    ? "http://localhost:3001"
    : env.ADMIN_ORIGIN || "http://localhost:3001"
  : "";
const supa =
  !demo && env.SUPABASE_URL && env.SUPABASE_SECRET_KEY
    ? createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;
const db = new PrismaClient();
const media = storage(db, !!demo, supa, () => read(true));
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
  const site = await loadSite(db, admin);
  if (!site)
    return demo
      ? sample
      : {
          ...sample,
          entries: [],
          profile: { ...sample.profile, bio: { th: "", en: "" }, skills: [] },
        };
  if (!admin) {
    site.entries = site.entries.filter(
      (e) =>
        !e.trashed && site.sections.some((s) => s.key === e.kind && s.visible),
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
app.get("/site", async (_, res) => res.json(await media.present(await read())));
app.get("/projects", async (_, res) =>
  res.json(
    (await media.present(await read())).entries.filter(
      (x) => x.kind === "projects",
    ),
  ),
);
app.get("/profile", async (_, res) =>
  res.json((await media.present(await read())).profile),
);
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
  if (!auth?.startsWith("Bearer "))
    return res.status(401).json({ error: "กรุณาเข้าสู่ระบบ" });
  if (!supa)
    return res
      .status(503)
      .json({ error: "ยังไม่ได้ตั้งค่า Supabase Secret Key ที่ API" });
  const {
    data: { user },
    error,
  } = await supa.auth.getUser(auth.slice(7));
  if (error || !user)
    return res.status(401).json({ error: "กรุณาเข้าสู่ระบบอีกครั้ง" });
  if (!user.email_confirmed_at || user.app_metadata.provider !== "google")
    return res.status(403).json({ error: "กรุณาใช้บัญชี Google ที่ยืนยันแล้ว" });
  if (!env.ADMIN_USER_ID)
    return res.status(403).json({
      error:
        "เข้าสู่ระบบแล้ว รอตั้งค่า ADMIN_USER_ID ใน API · รหัสบัญชีลงท้าย " +
        user.id.slice(-8),
    });
  if (user.id !== env.ADMIN_USER_ID)
    return res.status(403).json({ error: "บัญชีนี้ไม่มีสิทธิ์จัดการเว็บไซต์" });
  next();
});
app.get("/admin/site", async (_, res) =>
  res.json(await media.present(await read(true))),
);
// Validate one intent, then persist only the rows it changes under a revision lock.
app.patch("/admin/site", async (req, res) => {
  const checked = change.safeParse(media.normalize(req.body));
  if (!checked.success)
    return res.status(422).json({
      error: checked.error.issues
        .map((i) => i.path.join(".") + " " + i.message)
        .join(", "),
    });
  const command = checked.data;
  const previous = await read(true);
  if (req.body.revision !== previous.revision)
    return res.status(409).json({ error: "มีการแก้ไขจากอีกหน้าต่าง กรุณาโหลดใหม่" });
  const { revision, entries: original, ...config } = previous;
  const entries = [...original];
  const timestamp = new Date().toISOString();
  let settings = config;
  const bad = (error: string) => res.status(422).json({ error });
  if (command.action === "settings") {
    settings = command.settings;
    const assignments = new Map(
      command.assignments.map((a) => [a.id, a.category]),
    );
    entries.forEach((x, i) => {
      const category = assignments.get(x.id);
      if (category !== undefined && category !== x.category)
        entries[i] = { ...x, category, updatedAt: timestamp };
    });
  } else if (command.action === "order") {
    const byId = new Map(entries.map((x) => [x.id, x]));
    if (
      new Set(command.ids).size !== entries.length ||
      command.ids.length !== entries.length ||
      command.ids.some((id) => !byId.has(id))
    )
      return bad("ลำดับไม่ถูกต้อง");
    command.ids.forEach((id, i) => (entries[i] = byId.get(id)!));
  } else if (command.action === "purge") {
    const index = entries.findIndex((x) => x.id === command.id && x.trashed);
    if (index < 0) return bad("ต้องย้ายไปถังขยะก่อน");
    entries.splice(index, 1);
    entries.forEach((x, i) => {
      if (x.related.includes(command.id))
        entries[i] = {
          ...x,
          related: x.related.filter((id) => id !== command.id),
        };
    });
  } else {
    const { action, item } = command;
    const index = entries.findIndex((x) => x.id === item.id);
    const old = entries[index];
    if (old && old.kind !== item.kind) return bad("ประเภทไม่ตรงกัน");
    if (action === "draft" && old?.published)
      return bad("ไม่สามารถบันทึกทับรายการที่เผยแพร่แล้วโดยอัตโนมัติ");
    if (old?.trashed && action !== "restore") return bad("กู้คืนรายการก่อนแก้ไข");
    let value: Entry;
    if (action === "draft" || action === "publish") {
      value = { ...item, trashed: false, published: action === "publish" };
      if (value.published && !value.title.th.trim() && !value.title.en.trim())
        return bad("กรุณากรอกชื่อเรื่องก่อนเผยแพร่");
      for (const lang of ["th", "en"] as const)
        value.body[lang] = clean(value.body[lang]);
    } else {
      if (!old) return bad("ไม่พบรายการ");
      value =
        action === "feature"
          ? { ...old, featured: !old.featured }
          : { ...old, published: false, trashed: action === "trash" };
    }
    value.updatedAt = timestamp;
    if (old) entries[index] = value;
    else entries.push(value);
  }
  const result = await commitSite(db, previous, {
    revision: revision + 1,
    entries,
    ...settings,
  });
  if (!result)
    return res.status(409).json({ error: "ข้อมูลเปลี่ยนแล้ว กรุณาโหลดใหม่" });
  res.json(await media.present(result));
});
app.use("/admin", media.router);
if (demo)
  app.use(
    "/media",
    express.static(".local", {
      setHeaders: (r) => r.setHeader("X-Content-Type-Options", "nosniff"),
    }),
  );
app.use(((err, req, res, next) => {
  if (err.code === "P2003")
    return res
      .status(409)
      .json({ error: "กรุณาตรวจสอบรายการที่เชื่อมโยงหรือไฟล์ที่ยังใช้งานอยู่" });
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
