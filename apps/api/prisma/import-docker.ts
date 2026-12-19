import { PrismaClient, Prisma } from "@prisma/client";
import { parse } from "dotenv";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { loadSite, initialize, transactionOptions } from "../src/repository";

const local = parse(readFileSync(".env")).DATABASE_URL;
const source = new URL(local);
const target = new URL(process.env.DIRECT_URL || "");
const project = new URL(process.env.SUPABASE_URL || "").hostname;
if (
  process.env.LOCAL_DEMO !== "false" ||
  source.hostname !== "127.0.0.1" ||
  source.port !== "55437" ||
  source.pathname !== "/portfolio" ||
  !project.endsWith(".supabase.co") ||
  target.hostname !== "db." + project ||
  target.pathname !== "/postgres"
)
  throw Error(
    "Expected local Compose source and a matching Supabase direct connection",
  );
const docker = new PrismaClient({ datasourceUrl: local });
const cloud = new PrismaClient({ datasourceUrl: target.href });
async function run() {
  const snapshot = await loadSite(docker);
  if (!snapshot) throw Error("No local portfolio");
  mkdirSync(".backups", { recursive: true });
  const backup = ".backups/docker-" + Date.now() + ".json";
  writeFileSync(backup, JSON.stringify(snapshot, null, 2), { flag: "wx" });
  console.log("Docker backup:", backup);
  const { entries, revision } = snapshot;
  if (/(?:localhost|127\.0\.0\.1):3002\/media\//.test(JSON.stringify(snapshot)))
    throw Error("Move local media before importing.");
  await cloud.$transaction(
    (tx) => initialize(tx, snapshot),
    transactionOptions,
  );
  console.log(
    "Verified",
    entries.length,
    "entries and all settings at revision",
    revision,
  );
}
run()
  .catch((error) => {
    console.error(
      error instanceof Prisma.PrismaClientKnownRequestError ||
        error instanceof Prisma.PrismaClientInitializationError
        ? "Database error, check the connection and migrations"
        : error.message,
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await Promise.all([docker.$disconnect(), cloud.$disconnect()]);
  });
