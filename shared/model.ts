import { z } from "zod";
export const labels = {
  experience: ["ประสบการณ์", "Experience"],
  projects: ["โปรเจกต์", "Projects"],
  activities: ["กิจกรรมและรางวัล", "Activities & Awards"],
  about: ["เกี่ยวกับฉัน", "About me"],
  contact: ["ติดต่อ", "Contact"],
} as const;
export type Section = keyof typeof labels;
export type Lang = "th" | "en";
const str = z.string().max(5000);
const demoSkills = [
  { name: "frontend", items: ["React", "Next.js", "TypeScript"] },
  { name: "backend", items: ["Node.js"] },
  { name: "database", items: ["PostgreSQL"] },
  { name: "iot", items: ["ESP32"] },
];
// Profiles created before grouped skills used a comma-separated string.
function migrateSkills(value: string) {
  if (value === "TypeScript, React, Node.js, PostgreSQL, ESP32")
    return demoSkills;
  const items = value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return items.length ? [{ name: "tools", items }] : [];
}
const skills = z
  .union([
    str.transform(migrateSkills),
    z.array(
      z.object({
        name: z.string().trim().min(1, "กรุณาตั้งชื่อหมวด").max(100),
        items: z
          .array(str)
          .transform((values) => [
            ...new Set(values.map((item) => item.trim()).filter(Boolean)),
          ])
          .refine(
            (values) => values.length > 0,
            "กรุณาใส่เทคโนโลยีอย่างน้อยหนึ่งรายการ",
          ),
      }),
    ),
  ])
  .refine(
    (groups) =>
      new Set(groups.map((g) => g.name.toLowerCase())).size === groups.length,
    "ชื่อหมวดซ้ำกัน",
  )
  .refine((groups) => {
    const all = groups.flatMap((g) => g.items);
    return all.length === new Set(all).size;
  }, "แต่ละเทคโนโลยีอยู่ได้หนึ่งหมวด กรุณาตรวจสอบชื่อซ้ำ");
const link = z.union([z.literal(""), z.url({ protocol: /^https?$/ })]);
const asset = z.union([link, z.string().regex(/^\/(profile|[012])\.webp$/)]);
const pair = z.object({ th: str, en: str });
const milestone = z.object({
  id: z.string().uuid(),
  kind: z.enum(["work", "university"]),
  period: pair,
  title: pair.refine((value) => Boolean(value.th.trim() || value.en.trim())),
  org: pair,
  description: pair,
});
export type Milestone = z.infer<typeof milestone>;
export const bi = (th = "", en = "") => ({ th, en });
export function pick(p: ReturnType<typeof bi>, l: Lang) {
  return p[l] || p.th || p.en;
}
const section = z.object({
  key: z.enum(["experience", "projects", "activities", "about", "contact"]),
  visible: z.boolean(),
});
export const entry = z
  .object({
    id: z.string().regex(/^[a-z0-9-]{1,80}$/),
    kind: z.enum(["experience", "projects", "activities"]),
    published: z.boolean(),
    trashed: z.boolean().optional(),
    updatedAt: z.string().datetime().optional(),
    technologies: z.array(str).optional(),
    featured: z.boolean(),
    title: pair,
    org: pair,
    period: pair,
    description: pair,
    body: z.object({ th: z.string().max(120000), en: z.string().max(120000) }),
    category: str,
    tags: str,
    cover: asset,
    companyLogo: asset.default(""),
    gallery: z.array(asset),
    github: link,
    demo: link,
    related: z.array(str),
  })
  .refine(
    (e) =>
      !e.published ||
      (!e.trashed && !!(e.title.th.trim() || e.title.en.trim())),
    { message: "กรุณากรอกชื่อเรื่องก่อนเผยแพร่" },
  );
export const preferences = z.object({
  hero: z.boolean().default(true),
  animation: z.boolean().default(true),
  limits: z
    .object({
      projects: z.number().int().min(1).max(24),
      experience: z.number().int().min(1).max(24),
      activities: z.number().int().min(1).max(24),
    })
    .default({ projects: 3, experience: 2, activities: 3 }),
  siteTitle: z.string().max(120).default(""),
  description: pair.default({ th: "", en: "" }),
});
export const schema = z.object({
  preferences: preferences.default(() => preferences.parse({})),
  revision: z.number().int().nonnegative(),
  profile: z.object({
    name: str.min(1),
    role: pair,
    bio: pair,
    about: pair.default({ th: "", en: "" }),
    aboutPhoto: asset.default(""),
    timeline: z.array(milestone).default([]),
    education: pair,
    skills,
    photo: asset,
    github: link,
    email: z.union([z.literal(""), z.email()]),
    contactMessage: pair.default({ th: "", en: "" }),
    social: link,
    resume: z.object({ th: link, en: link }),
  }),
  sections: z
    .array(section)
    .length(5)
    .refine((a) => new Set(a.map((x) => x.key)).size === 5),
  entries: z
    .array(entry)
    .refine((a) => new Set(a.map((x) => x.id)).size === a.length),
  categories: z
    .array(str)
    .refine((rows) => new Set(rows).size === rows.length, "ชื่อหมวดซ้ำกัน"),
});
export type Site = z.infer<typeof schema>;
export type Entry = z.infer<typeof entry>;
export function blank(kind: Entry["kind"], id: string): Entry {
  return {
    id,
    kind,
    published: false,
    featured: false,
    title: bi(),
    org: bi(),
    period: bi(),
    description: bi(),
    body: bi(),
    category: "",
    tags: "",
    cover: "",
    companyLogo: "",
    gallery: [],
    github: "",
    demo: "",
    related: [],
  };
}
export const sample: Site = {
  preferences: preferences.parse({}),
  revision: 0,
  profile: {
    about: bi(),
    aboutPhoto: "",
    timeline: [],
    name: "Aticha",
    role: bi("Software Developer & IoT", "Software Developer & IoT"),
    bio: bi(
      "ผมอธิชา นักพัฒนาซอฟต์แวร์ที่ชอบสร้างเว็บและหุ่นยนต์ สนใจการเชื่อมต่อซอฟต์แวร์กับอุปกรณ์ IoT เพื่อแก้ปัญหาในชีวิตประจำวัน",
      "I’m Aticha. I build web apps and robots, connecting software with IoT devices to solve everyday problems.",
    ),
    education: bi(),
    skills: demoSkills,
    photo: "/profile.webp",
    github: "https://github.com/aticha-meet",
    email: "",
    contactMessage: bi(),
    social: "",
    resume: bi(),
  },
  sections: (Object.keys(labels) as Section[]).map((key) => ({
    key,
    visible: true,
  })),
  categories: [
    "Web",
    "IoT",
    "Robotics",
    "Research",
    "Internship",
    "Teaching",
    "Competition",
    "Workshop",
  ],
  entries: [
    {
      ...blank("experience", "intern"),
      title: bi("Software Developer (Intern)", "Software Developer (Intern)"),
      org: bi("บริษัทเทคโนโลยีด้าน IoT", "IoT technology company"),
      period: bi("มิ.ย. 2024 – ปัจจุบัน", "Jun 2024 – Present"),
      description: bi(
        "พัฒนาเว็บสำหรับจัดการและติดตามอุปกรณ์ IoT ร่วมออกแบบระบบและทดสอบกับอุปกรณ์จริง",
        "Built a dashboard for monitoring IoT devices and tested it on real hardware.",
      ),
      category: "Internship",
    },
    {
      ...blank("experience", "part-time"),
      title: bi(
        "Software Developer (Part-time)",
        "Software Developer (Part-time)",
      ),
      org: bi("โครงการมหาวิทยาลัย", "University project"),
      period: bi("ก.ค. 2023 – พ.ค. 2024", "Jul 2023 – May 2024"),
      description: bi(
        "ออกแบบระบบลงทะเบียนกิจกรรมของคณะและปรับหน้าจอให้ใช้งานได้สะดวกบนมือถือ",
        "Designed a mobile-friendly registration system for university events.",
      ),
      category: "Web",
    },
    ...[
      [
        "Smart Farm IoT",
        "ระบบติดตามสภาพแวดล้อมในฟาร์ม",
        "Sensor network for farm monitoring",
        "IoT",
        "ESP32, IoT, Sensor",
        "อ่านค่าความชื้นดินจากเซนเซอร์ ส่งข้อมูลผ่าน MQTT ไปยังแดชบอร์ดเพื่อช่วยวางแผนรดน้ำ",
        "Soil sensors report over MQTT to a dashboard for irrigation planning.",
      ],
      [
        "TaskFlow",
        "เว็บจัดการงานร่วมกันในทีม",
        "Team task board",
        "Web",
        "React, Node.js",
        "จัดงานเป็นคอลัมน์ตามสถานะและกำหนดผู้รับผิดชอบได้",
        "Group tasks by status and assign owners.",
      ],
      [
        "BusTrack",
        "ติดตามตำแหน่งรถโดยสารแบบเรียลไทม์",
        "Live bus tracking map",
        "Web",
        "GPS, Maps, WebSocket",
        "รับพิกัดจากรถโดยสารและแสดงตำแหน่งบนแผนที่",
        "Plot GPS updates from buses on a live map.",
      ],
    ].map(([title, th, en, category, tags, a, b], i) => ({
      ...blank("projects", "project-" + i),
      title: bi(title, title),
      cover: "/" + i + ".webp",
      description: bi(th, en),
      category,
      tags,
      featured: true,
      body: bi(a, b),
    })),
    ...[
      ["การแข่งขันหุ่นยนต์", "Robotics competition", "Competition"],
      ["Smart City Hackathon", "Smart City Hackathon", "Competition"],
      ["เวิร์กช็อป IoT", "IoT workshop", "Workshop"],
    ].map(([th, en, category], i) => ({
      ...blank("activities", "activity-" + i),
      title: bi(th, en),
      category,
      period: bi(String(2024 - i)),
      related: i === 2 ? ["project-0"] : [],
    })),
  ].map((x) => ({ ...x, published: true })),
};
