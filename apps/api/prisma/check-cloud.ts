import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";
import { parse } from "dotenv";
import fs from "node:fs";
import { formats, maxSize } from "../src/storage";
const env = process.env;
const db = new PrismaClient();
const admin = parse(fs.readFileSync("../admin/.env.supabase"));
async function main() {
  const url = env.SUPABASE_URL,
    secret = env.SUPABASE_SECRET_KEY,
    name = env.SUPABASE_BUCKET || "portfolio";
  if (
    !url ||
    !secret?.startsWith("sb_secret_") ||
    env.LOCAL_DEMO !== "false" ||
    admin.NEXT_PUBLIC_LOCAL_DEMO !== "false" ||
    url !== admin.NEXT_PUBLIC_SUPABASE_URL ||
    !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)
  )
    throw Error("Check both .env.supabase files and the server secret key");
  const project = new URL(url).hostname;
  const conn = new URL(env.DATABASE_URL || "");
  if (
    conn.hostname !== "db." + project &&
    !(
      conn.hostname.endsWith(".pooler.supabase.com") &&
      conn.username.endsWith("." + project.split(".")[0])
    )
  )
    throw Error("Database host does not match Supabase project");
  console.log("Project:", project, "Entries:", await db.entry.count());
  const supabase = createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: buckets, error } = await supabase.storage.listBuckets();
  if (error) throw Error("Check Supabase secret key and Storage access");
  if (!buckets.some((b) => b.id === name) && process.argv.includes("--init")) {
    const { error } = await supabase.storage.createBucket(name, {
      public: false,
      fileSizeLimit: maxSize,
      allowedMimeTypes: Object.keys(formats),
    });
    if (error) throw Error("Cannot create the private media bucket");
  }
  const { data: bucket, error: missing } =
    await supabase.storage.getBucket(name);
  if (
    missing ||
    !bucket ||
    bucket.public ||
    bucket.file_size_limit !== maxSize ||
    !bucket.allowed_mime_types ||
    Object.keys(formats).some((t) => !bucket.allowed_mime_types?.includes(t)) ||
    bucket.allowed_mime_types.some((t) => !Object.hasOwn(formats, t))
  )
    throw Error("Check private portfolio bucket, size limit and MIME types");
  console.log("Storage:", name, "private, 10 MB, 4 MIME types");
  const auth = await fetch(url + "/auth/v1/settings", {
    headers: { apikey: admin.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY },
  });
  if (!auth.ok) throw Error("Check the CMS publishable key");
  const settings = await auth.json();
  console.log(
    "Google provider:",
    settings.external.google ? "enabled" : "pending",
  );
  if (!env.ADMIN_USER_ID) {
    console.log("Admin UUID: pending");
    process.exitCode = 2;
    return;
  }
  const { data, error: userError } = await supabase.auth.admin.getUserById(
    env.ADMIN_USER_ID,
  );
  if (userError || data.user.app_metadata.provider !== "google")
    throw Error("ADMIN_USER_ID must match your Google user");
  console.log("Google admin: matched");
  if (!settings.external.google) process.exitCode = 2;
}
main()
  .catch((e) => {
    console.error(
      e.constructor === Error
        ? e.message
        : "Check cloud environment and database connectivity",
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
