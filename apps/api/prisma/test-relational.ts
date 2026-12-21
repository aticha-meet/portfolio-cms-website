import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { bi, blank, sample, type Site } from "../../../shared/model";
import {
  canonical,
  initialize,
  loadSite,
  persist,
  transactionOptions,
} from "../src/repository";
import { privateMedia } from "../src/storage";

const target = new URL(process.env.DATABASE_URL!);
if (
  process.env.LOCAL_DEMO !== "true" ||
  target.host !== "127.0.0.1:55437" ||
  target.pathname !== "/portfolio" ||
  target.search
)
  throw Error("Run this test only on the Docker demo");
const db = new PrismaClient();
const rollback = new Error("Rollback test data");

async function test() {
  const media = privateMedia("https://example.test", "portfolio");
  const files = [
    "profile/profile.webp",
    "projects/0.webp",
    "gallery/" + randomUUID() + "_YWJj.webp",
  ];
  const references = files.map(media.reference);
  const rendered = await media.resolve(
    references,
    async (paths) =>
      new Map(
        paths.map((p) => [
          p,
          media.reference(p).replace("/authenticated/", "/sign/") +
            "?token=test",
        ]),
      ),
  );
  assert(rendered.every((u) => u.endsWith("?token=test")));
  assert.deepEqual(media.normalize(rendered), references);

  await db.$transaction(async (tx) => {
    let previous =
      (await loadSite(tx)) ??
      (await initialize(tx, { ...sample, revision: 1 }));
    const start = previous;
    async function change(fn: (s: Site) => void) {
      const next = structuredClone(previous);
      next.revision++;
      fn(next);
      const expected = canonical(next);
      assert(await persist(tx, expected, previous));
      assert.deepEqual(await loadSite(tx), expected);
      previous = expected;
    }
    const id = randomUUID();
    const internshipId = randomUUID();
    await change((s) => {
      s.entries.push({
        ...blank("experience", internshipId),
        title: bi("ฝึกงาน", "Intern"),
        published: true,
        cover: references[1],
        companyLogo: references[2],
      });
    });
    const internship = (await loadSite(tx, false))?.entries.find(
      (e) => e.id === internshipId,
    );
    assert.equal(internship?.companyLogo, references[2]);
    assert.equal(internship?.cover, references[1]);
    await change((s) => {
      s.entries.find((e) => e.id === internshipId)!.companyLogo = "";
    });
    assert.equal(
      await tx.entryMedia.count({ where: { entryId: internshipId, role: "logo" } }),
      0,
    );
    await change((s) => {
      s.entries = s.entries.filter((e) => e.id !== internshipId);
    });
    const category = "test-" + id;
    const visible = async () =>
      (await loadSite(tx, false))?.entries.some((e) => e.id === id);
    await change((s) => {
      s.categories.push(category);
      s.profile.skills.push({ name: category, items: [id] });
      s.profile.timeline.push({
        id,
        kind: "university",
        title: bi("ทดสอบ", "Test"),
        description: bi(),
        org: bi(),
        period: bi(),
      });
      s.profile.aboutPhoto = references[0];
      s.entries.unshift({
        ...blank("projects", id),
        title: bi("หุ่นยนต์", "Robot"),
        category,
        tags: "Robot, IoT",
        technologies: [id],
        related: s.entries.slice(0, 1).map((e) => e.id),
        cover: references[1],
        gallery: [references[0], references[2]],
        body: bi('<p><img src="' + references[2] + '"></p>'),
      });
    });
    assert.equal(await visible(), false);
    assert.equal(await tx.entryMedia.count({ where: { entryId: id } }), 4);
    assert.equal(await persist(tx, previous, start), false);
    await change((s) => {
      s.sections.reverse();
      s.profile.skills.pop();
      s.categories[s.categories.length - 1] = category + "-edited";
      const entry = s.entries[0];
      entry.category = category + "-edited";
      entry.published = true;
      entry.gallery.reverse();
      entry.title.en = "Revised";
      s.entries.reverse();
    });
    assert.equal(await visible(), true);
    await change((s) => {
      Object.assign(
        s.entries.find((e) => e.id === id)!,
        { published: false, trashed: true },
      );
    });
    assert.equal(await visible(), false);
    await change((s) => {
      s.entries = s.entries.filter((e) => e.id !== id);
      s.categories.pop();
    });
    assert.equal(
      await tx.entryTranslation.count({ where: { entryId: id } }),
      0,
    );
    assert.equal(await tx.entryMedia.count({ where: { entryId: id } }), 0);
    throw rollback;
  }, transactionOptions);
}
test()
  .catch((err) => {
    if (err !== rollback) throw err;
    console.log(
      "PASS: media, draft, stale revision, profile, order, publish, trash and purge (rolled back)",
    );
  })
  .finally(() => db.$disconnect());
