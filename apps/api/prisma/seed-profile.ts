import "dotenv/config";
import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
import { bi, schema, sample } from "../../../shared/model";

// Only fill missing demo fields on the local Compose database.
const url = new URL(process.env.DATABASE_URL ?? "");
if (
  url.hostname !== "127.0.0.1" ||
  url.port !== "55437" ||
  url.pathname !== "/portfolio" ||
  process.env.LOCAL_DEMO !== "true"
)
  throw new Error("Local demo database required");
const db = new PrismaClient();
async function seed() {
  const row = await db.portfolio.findUnique({ where: { id: 1 } });
  const { revision, entries, ...baseline } = sample;
  const settings = (row?.settings ?? baseline) as typeof baseline;
  const p = settings.profile;
  const before = JSON.stringify(p);
  const about = bi(
    "ผมเริ่มเขียนโปรแกรมจากการทำหุ่นยนต์แข่งกับเพื่อน ๆ ตอนนั้นอยากเห็นว่าหุ่นยนต์อ่านค่าอะไรได้บ้างระหว่างวิ่ง เลยลองทำเว็บแสดงข้อมูลจากเซนเซอร์แบบเรียลไทม์ นั่นเป็นจุดเริ่มต้นที่ทำให้ผมสนใจทั้งเว็บและ IoT",
    "I got into programming by building robots with friends for competitions. I wanted to see what our robot sensed on the track, so I built a web dashboard for live sensor readings. That’s how I got hooked on web development and IoT.",
  );
  if (p.about?.th === "Hello World") p.about.th += "\n" + about.th;
  else if (!p.about?.th && !p.about?.en) p.about = about;
  if (p.about.th.endsWith(about.th) && !p.about.en)
    p.about.en = "Hello World\n" + about.en;
  if (!p.education.th && !p.education.en)
    p.education = bi(
      "กำลังศึกษาสาขาวิศวกรรมคอมพิวเตอร์ คณะวิศวกรรมศาสตร์ มหาวิทยาลัยตัวอย่าง",
      "I’m studying Computer Engineering at the Faculty of Engineering, Example University.",
    );
  if (!p.contactMessage?.th && !p.contactMessage?.en)
    p.contactMessage = bi(
      "มีโปรเจกต์อยากชวนทำ หรืออยากแลกเปลี่ยนไอเดียเรื่องเว็บ หุ่นยนต์ และ IoT ทักมาได้เลยครับ",
      "Have a project in mind or want to swap ideas about the web, robotics or IoT? I’d love to hear from you.",
    );
  if (!p.email) p.email = "aticha@example.com";
  schema.parse({ ...settings, revision, entries: [] });
  if (before === JSON.stringify(p))
    return console.log("Profile already populated");
  if (row)
    await db.portfolio.update({
      where: { id: 1, revision: row.revision },
      data: { settings, revision: { increment: 1 } },
    });
  else
    await db.portfolio.create({
      data: {
        id: 1,
        settings,
        entries: {
          create: entries.map(
            ({ id, kind, published, ...content }, position) => ({
              id,
              kind,
              published,
              position,
              content,
            }),
          ),
        },
      },
    });
  const stored = await db.portfolio.findUniqueOrThrow({
    where: { id: 1 },
    include: { _count: { select: { entries: true } } },
  });
  assert.deepEqual(stored.settings, settings);
  console.log({
    revision: stored.revision,
    entries: stored._count.entries,
    profileSaved: true,
  });
}
seed().finally(() => db.$disconnect());
