import {
  labels,
  pick,
  type Entry,
  type Lang,
  type Section,
  type Site,
} from "../../../../shared/model";
export type Profile = Site["profile"];
export function locale(lang: Lang) {
  const en = lang === "en",
    home = en ? "/en/" : "/";
  return {
    en,
    home,
    t: (th: string, english: string) => (en ? english : th),
    tr: (v: Profile["bio"]) => pick(v, lang),
    title: (key: Section) => labels[key][Number(en)],
    href: (x: Entry) => home + x.kind + "/" + x.id,
  };
}
