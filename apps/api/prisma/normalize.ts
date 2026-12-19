import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { mkdirSync, writeFileSync } from "node:fs";
import { initialize, transactionOptions } from "../src/repository";
import { schema } from "../../../shared/model";
const db = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL });
async function migrate() {
  await db.$transaction(async (tx) => {
    const [legacy] = await tx.$queryRaw<
      { exists: boolean }[]
    >`SELECT to_regclass('public."Portfolio"') IS NOT NULL AS exists`;
    if (!legacy.exists) return;
    await tx.$executeRaw`LOCK TABLE public."Portfolio", public."Entry" IN ACCESS EXCLUSIVE MODE`;
    const rows = await tx.$queryRaw<
      { id: number; settings: object; revision: number }[]
    >`SELECT * FROM public."Portfolio"`;
    const entries = await tx.$queryRaw<
      {
        content: object;
        kind: string;
        published: boolean;
        id: string;
        position: number;
      }[]
    >`SELECT * FROM public."Entry" ORDER BY position`;
    if (rows.length > 1 || (rows.length && rows[0].id !== 1))
      throw Error("Expected a single portfolio");
    if (rows.length) {
      const [{ settings, revision }] = rows;
      mkdirSync(".backups", { recursive: true });
      const file =
        ".backups/" +
        (process.env.LOCAL_DEMO === "true" ? "local" : "cloud") +
        "-legacy-" +
        Date.now() +
        ".json";
      writeFileSync(file, JSON.stringify({ ...rows[0], entries }, null, 2), {
        flag: "wx",
      });
      console.log("Backup:", file);
      const snapshot = schema.parse({
        ...settings,
        revision,
        entries: entries.map(({ content, kind, published, id }) => ({
          ...content,
          id,
          kind,
          published,
        })),
      });
      await initialize(tx, snapshot);
      console.log(
        "Matched",
        entries.length,
        "entries and configuration at revision",
        revision,
      );
    }
    // Keep the old tables and constraints out of the exposed schema for rollback.
    await tx.$executeRaw`CREATE SCHEMA IF NOT EXISTS portfolio_legacy`;
    await tx.$executeRaw`REVOKE ALL ON SCHEMA portfolio_legacy FROM PUBLIC`;
    await tx.$executeRaw`ALTER TABLE public."Entry" SET SCHEMA portfolio_legacy`;
    await tx.$executeRaw`ALTER TABLE public."Portfolio" SET SCHEMA portfolio_legacy`;
  }, transactionOptions);
  console.log("Relational schema ready");
}
migrate()
  .catch((e) => {
    console.error(e.code || "Migration error", e.message.slice(-600));
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
