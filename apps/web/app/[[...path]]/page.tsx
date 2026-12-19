import { cache } from "react";
import { notFound } from "next/navigation";
import axios from "axios";
import { type Site, pick, labels } from "../../../../shared/model";
import Portfolio from "../portfolio";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ path?: string[] }> };
const load = cache(
  async () =>
    (
      await axios.get<Site>(
        (process.env.API_URL || "http://127.0.0.1:3002") + "/site",
        { timeout: 10000 },
      )
    ).data,
);
async function resolve({ params }: Props) {
  const { path = [] } = await params;
  const lang = path[0] === "en" ? ("en" as const) : ("th" as const);
  const parts = lang === "en" ? path.slice(1) : path;
  const [group, id] = parts;
  const site = await load();
  const section = site.sections.find((s) => s.visible && s.key === group)?.key;
  const item = site.entries.find((e) => e.kind === section && e.id === id);
  if (parts.length > 2 || (group && !section) || (id && !item)) notFound();
  return { site, section, item, lang };
}
export async function generateMetadata(p: Props) {
  const { site, item, lang, section } = await resolve(p);
  const title = [
    item
      ? pick(item.title, lang)
      : section
        ? labels[section][Number(lang === "en")]
        : "",
    site.preferences.siteTitle || site.profile.name,
    pick(site.profile.role, lang),
  ]
    .filter(Boolean)
    .join(" | ");
  return {
    title,
    description: item
      ? pick(item.description, lang)
      : pick(site.preferences.description, lang) ||
        pick(site.profile.bio, lang),
    icons: { icon: "/logo.png" },
  };
}
export default async function Page(props: Props) {
  return <Portfolio {...await resolve(props)} />;
}
