import { Prisma, PrismaClient } from "@prisma/client";
import { isDeepStrictEqual as equal } from "node:util";
import { bi, schema, type Entry, type Site } from "../../../shared/model";
import { parseTags } from "../../../shared/parse-tags";

type Tx = Prisma.TransactionClient;
const orderBy = { position: "asc" } as const;
const byPosition = { orderBy };
const names = (rows: { name: string }[]) => rows.map((x) => x.name);
const languages = ["th", "en"] as const;

// A single snapshot of the site, including the ordered many-to-many relations.
export async function loadSite(db: Tx, admin = true): Promise<Site | null> {
  const site = await db.siteSettings.findUnique({
    where: { id: 1 },
    relationLoadStrategy: "join",
    include: {
      profile: {
        include: {
          contact: true,
          timelines: byPosition,
          groups: { orderBy, include: { skills: byPosition } },
        },
      },
      sections: byPosition,
      categories: byPosition,
      entries: {
        orderBy,
        where: admin ? {} : { published: true, trashed: false },
        include: {
          translations: true,
          tags: byPosition,
          skills: byPosition,
          related: byPosition,
          media: byPosition,
        },
      },
    },
  });
  if (!site) return null;
  const p = site.profile,
    c = p?.contact;
  if (!p || !c) throw Error("Incomplete site profile");
  return schema.parse({
    revision: site.revision,
    preferences: {
      siteTitle: site.siteTitle,
      description: bi(site.descriptionTh, site.descriptionEn),
      hero: site.hero,
      animation: site.animation,
      limits: Object.fromEntries(
        site.sections
          .filter((s) => s.itemLimit !== null)
          .map((s) => [s.key, s.itemLimit]),
      ),
    },
    profile: {
      name: p.name,
      role: bi(p.roleTh, p.roleEn),
      bio: bi(p.bioTh, p.bioEn),
      about: bi(p.aboutTh, p.aboutEn),
      education: bi(p.educationTh, p.educationEn),
      photo: p.photo ?? "",
      aboutPhoto: p.aboutPhoto ?? "",
      resume: bi(p.resumeTh ?? "", p.resumeEn ?? ""),
      email: c.email,
      github: c.github,
      social: c.social,
      contactMessage: bi(c.messageTh, c.messageEn),
      skills: p.groups.map((group) => ({
        name: group.name,
        items: names(group.skills),
      })),
      timeline: p.timelines.map((t) => ({
        id: t.id,
        kind: t.kind,
        period: bi(t.periodTh, t.periodEn),
        title: bi(t.titleTh, t.titleEn),
        org: bi(t.orgTh, t.orgEn),
        description: bi(t.descriptionTh, t.descriptionEn),
      })),
    },
    sections: site.sections.map(({ key, visible }) => ({ key, visible })),
    categories: names(site.categories),
    entries: site.entries.map((e) => {
      const th = e.translations.find((t) => t.lang === "th"),
        en = e.translations.find((t) => t.lang === "en");
      if (!th || !en) throw Error("Incomplete translations for " + e.id);
      return {
        id: e.id,
        kind: e.kind,
        published: e.published,
        featured: e.featured,
        trashed: e.trashed,
        updatedAt: e.updatedAt?.toISOString(),
        title: bi(th.title, en.title),
        period: bi(th.period, en.period),
        org: bi(th.org, en.org),
        description: bi(th.description, en.description),
        body: bi(th.body, en.body),
        github: e.github,
        demo: e.demo,
        category: e.category ?? "",
        tags: names(e.tags).join(", "),
        technologies: names(e.skills),
        related: e.related.map((r) => r.relatedId),
        cover: e.media.find((m) => m.role === "cover")?.url ?? "",
        companyLogo: e.media.find((m) => m.role === "logo")?.url ?? "",
        gallery: e.media.filter((m) => m.role === "gallery").map((m) => m.url),
      };
    }),
  });
}

export function canonical(site: Site): Site {
  return schema.parse({
    ...site,
    entries: site.entries.map((e) => ({
      ...e,
      trashed: e.trashed ?? false,
      updatedAt: e.updatedAt,
      technologies: [...new Set(e.technologies ?? [])],
      tags: parseTags(e.tags).join(", "),
    })),
  });
}

function filesOf(e: Entry) {
  const inline = new Set<string>();
  for (const lang of languages) {
    for (const match of e.body[lang].matchAll(/<img\b[^>]*?\bsrc="([^"]+)"/gi))
      inline.add(match[1].replaceAll("&amp;", "&"));
  }
  const links = (role: string, urls: string[]) =>
    urls.map((url, position) => ({ entryId: e.id, url, role, position }));
  return [
    ...links("cover", e.cover ? [e.cover] : []),
    ...links("logo", e.companyLogo ? [e.companyLogo] : []),
    ...links("gallery", e.gallery),
    ...links("inline", [...inline]),
  ];
}

async function ensureMedia(tx: Tx, urls: string[]) {
  const data = [...new Set(urls.filter(Boolean))].map((url) => ({
    url,
    name: url.split("?")[0].split("/").pop() || "image",
  }));
  if (data.length) await tx.media.createMany({ data, skipDuplicates: true });
}

async function saveProfile(tx: Tx, p: Site["profile"], prev?: Site["profile"]) {
  await ensureMedia(tx, [p.photo, p.aboutPhoto, p.resume.th, p.resume.en]);
  const profile = {
    name: p.name,
    photo: p.photo || null,
    aboutPhoto: p.aboutPhoto || null,
    resumeTh: p.resume.th || null,
    resumeEn: p.resume.en || null,
    roleTh: p.role.th,
    roleEn: p.role.en,
    bioTh: p.bio.th,
    bioEn: p.bio.en,
    aboutTh: p.about.th,
    aboutEn: p.about.en,
    educationTh: p.education.th,
    educationEn: p.education.en,
  };
  await tx.profile.upsert({
    where: { id: 1 },
    create: { id: 1, ...profile },
    update: profile,
  });
  const contact = {
    email: p.email,
    github: p.github,
    social: p.social,
    messageTh: p.contactMessage.th,
    messageEn: p.contactMessage.en,
  };
  await tx.contact.upsert({
    where: { profileId: 1 },
    create: { profileId: 1, ...contact },
    update: contact,
  });
  if (!equal(p.timeline, prev?.timeline)) {
    if (prev?.timeline.length)
      await tx.timeline.deleteMany({ where: { profileId: 1 } });
    if (p.timeline.length)
      await tx.timeline.createMany({
        data: p.timeline.map((t, position) => ({
          id: t.id,
          profileId: 1,
          kind: t.kind,
          position,
          periodTh: t.period.th,
          periodEn: t.period.en,
          titleTh: t.title.th,
          titleEn: t.title.en,
          orgTh: t.org.th,
          orgEn: t.org.en,
          descriptionTh: t.description.th,
          descriptionEn: t.description.en,
        })),
      });
  }
  if (!equal(p.skills, prev?.skills)) {
    // Replacing a group sets group_name to NULL and retains skills referenced by past entries.
    if (prev?.skills.length)
      await tx.skillGroup.deleteMany({ where: { profileId: 1 } });
    if (p.skills.length) {
      await tx.skillGroup.createMany({
        data: p.skills.map(({ name }, position) => ({
          name,
          profileId: 1,
          position,
        })),
      });
      const rows = p.skills.flatMap((group) =>
        group.items.map((name, position) => ({
          name,
          position,
          group: group.name,
        })),
      );
      await tx.$executeRaw`INSERT INTO skills (name,group_name,position)
 SELECT name, "group", position FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) AS s(name text,"group" text,position int)
 ON CONFLICT(name) DO UPDATE SET group_name=excluded.group_name,position=excluded.position`;
    }
  }
}

function entryRow(e: Entry, position: number) {
  return {
    id: e.id,
    siteId: 1,
    kind: e.kind,
    position,
    published: e.published,
    featured: e.featured,
    trashed: !!e.trashed,
    updatedAt: e.updatedAt ? new Date(e.updatedAt) : null,
    category: e.category || null,
    github: e.github,
    demo: e.demo,
  };
}
const tagged = (e: Entry) =>
  parseTags(e.tags).map((name, position) => ({
    entryId: e.id,
    name,
    position,
  }));
const skilled = (e: Entry) =>
  (e.technologies || []).map((name, position) => ({
    entryId: e.id,
    name,
    position,
  }));
const translated = (e: Entry) =>
  languages.map((lang) => ({
    entryId: e.id,
    lang,
    title: e.title[lang],
    org: e.org[lang],
    period: e.period[lang],
    description: e.description[lang],
    body: e.body[lang],
  }));
const related = (e: Entry) =>
  e.related.map((relatedId, position) => ({
    entryId: e.id,
    relatedId,
    position,
  }));

async function saveEntries(tx: Tx, entries: Entry[], original: Entry[]) {
  const prior = new Map(original.map((e, i) => [e.id, { e, i }]));
  const changed = entries.filter((e) => !equal(prior.get(e.id)?.e, e));
  const added = entries.map(entryRow).filter((r) => !prior.has(r.id));
  if (added.length) await tx.entry.createMany({ data: added });
  for (const [i, e] of entries.entries()) {
    const old = prior.get(e.id);
    if (!old || (old.i === i && !changed.includes(e))) continue;
    const row = entryRow(e, i);
    if (!equal(row, entryRow(old.e, old.i)))
      await tx.entry.update({ where: { id: e.id }, data: row });
  }
  // Insert all entry IDs before linking related entries. Only replace changed relation sets.
  async function sync<T extends { entryId: string }>(
    map: (e: Entry) => T[],
    remove: (ids: string[]) => Promise<unknown>,
    insert: (data: T[]) => Promise<unknown>,
  ) {
    const clear: string[] = [],
      data: T[] = [];
    for (const e of changed) {
      const old = prior.get(e.id)?.e;
      const before = old ? map(old) : [],
        after = map(e);
      if (equal(before, after)) continue;
      if (before.length) clear.push(e.id);
      data.push(...after);
    }
    if (clear.length) await remove(clear);
    if (data.length) await insert(data);
  }
  await sync(
    translated,
    (ids) =>
      tx.entryTranslation.deleteMany({ where: { entryId: { in: ids } } }),
    (data) => tx.entryTranslation.createMany({ data }),
  );
  await sync(
    tagged,
    (ids) => tx.entryTag.deleteMany({ where: { entryId: { in: ids } } }),
    async (data) => {
      await tx.tag.createMany({
        data: data.map(({ name }) => ({ name })),
        skipDuplicates: true,
      });
      await tx.entryTag.createMany({ data });
    },
  );
  await sync(
    skilled,
    (ids) => tx.entrySkill.deleteMany({ where: { entryId: { in: ids } } }),
    async (data) => {
      await tx.skill.createMany({
        data: data.map(({ name }) => ({ name, position: 0 })),
        skipDuplicates: true,
      });
      await tx.entrySkill.createMany({ data });
    },
  );
  await sync(
    filesOf,
    (ids) => tx.entryMedia.deleteMany({ where: { entryId: { in: ids } } }),
    async (data) => {
      await ensureMedia(
        tx,
        data.map((f) => f.url),
      );
      await tx.entryMedia.createMany({ data });
    },
  );
  await sync(
    related,
    (ids) => tx.entryRelation.deleteMany({ where: { entryId: { in: ids } } }),
    (data) => tx.entryRelation.createMany({ data }),
  );
  const keep = new Set(entries.map((e) => e.id));
  const remove = original.map((e) => e.id).filter((id) => !keep.has(id));
  if (remove.length)
    await tx.entry.deleteMany({ where: { id: { in: remove } } });
}

export async function persist(tx: Tx, site: Site, previous?: Site) {
  const { preferences: p } = site;
  const settings = {
    revision: site.revision,
    hero: p.hero,
    animation: p.animation,
    siteTitle: p.siteTitle,
    descriptionTh: p.description.th,
    descriptionEn: p.description.en,
  };
  if (!previous) await tx.siteSettings.create({ data: { id: 1, ...settings } });
  else if (
    !(
      await tx.siteSettings.updateMany({
        where: { id: 1, revision: previous.revision },
        data: settings,
      })
    ).count
  )
    return false;
  if (!equal(site.profile, previous?.profile))
    await saveProfile(tx, site.profile, previous?.profile);
  if (
    !equal(site.sections, previous?.sections) ||
    !equal(p.limits, previous?.preferences.limits)
  ) {
    if (previous) await tx.section.deleteMany({ where: { siteId: 1 } });
    await tx.section.createMany({
      data: site.sections.map(({ key, visible }, position) => ({
        key,
        visible,
        position,
        siteId: 1,
        itemLimit: key === "contact" || key === "about" ? null : p.limits[key],
      })),
    });
  }
  if (!equal(site.categories, previous?.categories)) {
    const data = site.categories.map((name, position) => ({
      name,
      siteId: 1,
      position,
    }));
    if (!previous && data.length) await tx.category.createMany({ data });
    else
      for (const row of data)
        if (previous?.categories[row.position] !== row.name)
          await tx.category.upsert({
            where: { name: row.name },
            create: row,
            update: { position: row.position },
          });
  }
  await saveEntries(tx, site.entries, previous?.entries || []);
  const removed = previous?.categories.filter(
    (c) => !site.categories.includes(c),
  );
  if (removed?.length)
    await tx.category.deleteMany({ where: { name: { in: removed } } });
  return true;
}
export const transactionOptions = { timeout: 60000, maxWait: 10000 };
export async function commitSite(db: PrismaClient, previous: Site, next: Site) {
  const site = canonical(next);
  return db.$transaction(
    async (tx) =>
      (await persist(tx, site, previous.revision ? previous : undefined))
        ? site
        : null,
    transactionOptions,
  );
}
export async function initialize(tx: Tx, snapshot: Site) {
  const site = canonical(snapshot);
  if ((await tx.siteSettings.count()) || (await tx.entry.count()))
    throw Error("Target is not empty");
  await persist(tx, site);
  const restored = await loadSite(tx);
  if (!equal(restored, site))
    throw Error("Round-trip verification failed, rolling back");
  return site;
}
