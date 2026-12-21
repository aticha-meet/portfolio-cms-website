import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { isDeepStrictEqual } from "node:util";
import { loadSite, transactionOptions } from "../src/repository";
import { privateMedia } from "../src/storage";

const env = process.env;
const project = new URL(env.SUPABASE_URL!);
const name = env.SUPABASE_BUCKET || "portfolio";
if (
  env.LOCAL_DEMO !== "false" ||
  !project.hostname.endsWith(".supabase.co") ||
  new URL(env.DIRECT_URL!).hostname !== "db." + project.hostname
)
  throw Error("Check the Supabase connection");
const db = new PrismaClient({ datasourceUrl: env.DIRECT_URL });
const client = createClient(project.origin, env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const bucket = client.storage.from(name);
const media = privateMedia(project.origin, name);
const names = ["profile.webp", "0.webp", "1.webp", "2.webp"];

async function run() {
  const { data: info, error } = await client.storage.getBucket(name);
  if (error || info.public)
    throw Error("A private portfolio bucket is required");
  const files = await Promise.all(
    names.map(async (file) => {
      const path = (file === "profile.webp" ? "profile/" : "projects/") + file;
      const data = await readFile("../web/public/" + file);
      const { width, height } = await sharp(data).metadata();
      // Existing objects are reused only if the entire object matches the local original.
      const { error } = await bucket.upload(path, data, {
        contentType: "image/webp",
        upsert: false,
      });
      const copy = await bucket.download(path);
      if (
        !copy.data ||
        !data.equals(Buffer.from(await copy.data.arrayBuffer()))
      )
        throw Error(
          "Could not verify " + file + "; no existing file was overwritten",
        );
      console.log(
        error ? "Verified existing" : "Uploaded and verified",
        path,
        data.length,
        "bytes",
      );
      return {
        url: media.reference(path),
        path,
        name: file,
        mime: "image/webp",
        size: data.length,
        width,
        height,
      };
    }),
  );
  if (process.argv.includes("--upload-only")) return;
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM site_settings WHERE id=1 FOR UPDATE`;
    const before = await loadSite(tx);
    if (!before) throw Error("Run import after normalizing the database");
    const rewrite = (value: string) =>
      files.reduce(
        (text, f) =>
          text.replaceAll('src="/' + f.name + '"', 'src="' + f.url + '"'),
        value,
      );
    const url = (path: string) =>
      files.find((f) => path === "/" + f.name)?.url ?? path;
    const expected = structuredClone(before);
    expected.profile.photo = url(expected.profile.photo);
    expected.profile.aboutPhoto = url(expected.profile.aboutPhoto);
    for (const f of files) {
      const old = await tx.media.findUnique({ where: { url: "/" + f.name } });
      if (old) await tx.media.update({ where: { id: old.id }, data: f });
      else
        await tx.media.upsert({ where: { url: f.url }, create: f, update: f });
    }
    for (const e of expected.entries) {
      e.cover = url(e.cover);
      e.companyLogo = url(e.companyLogo);
      e.gallery = e.gallery.map(url);
      for (const lang of ["th", "en"] as const) {
        const body = rewrite(e.body[lang]);
        if (body !== e.body[lang]) {
          e.body[lang] = body;
          await tx.entryTranslation.update({
            where: { entryId_lang: { entryId: e.id, lang } },
            data: { body },
          });
        }
      }
    }
    if (!isDeepStrictEqual(expected, before)) {
      expected.revision++;
      await tx.siteSettings.update({
        where: { id: 1 },
        data: { revision: expected.revision },
      });
    }
    if (!isDeepStrictEqual(await loadSite(tx), expected))
      throw Error("Reference verification failed, rolling back");
    console.log(
      "Verified all content and image references, revision",
      expected.revision,
    );
  }, transactionOptions);
}
run()
  .catch((e) => {
    console.error(e.code || "Image import failed", e.message.slice(-300));
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
