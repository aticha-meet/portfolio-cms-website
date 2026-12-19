import {
  Download,
  ArrowRight,
  GraduationCap,
  BriefcaseBusiness,
} from "lucide-react";
import { locale, type Profile } from "./locale";
import { Portrait } from "./portrait";
import { TechStack } from "../../../../shared/tech-stack";
import type { Lang, Milestone } from "../../../../shared/model";
import { Git } from "./git";
function GitHub({ url }: { url: string }) {
  return url ? (
    <a className="btn" href={url}>
      <Git />
      GitHub
    </a>
  ) : null;
}
type Props = { profile: Profile; lang: Lang };
export function Hero({
  profile: p,
  lang,
  projects,
  animation,
}: { projects: boolean; animation: boolean } & Props) {
  const { en, t, tr } = locale(lang);
  return (
    <div className="hero">
      <div>
        <div className="hello">
          {t("สวัสดีครับ", "Hello")} <span>👋</span>
        </div>
        <h1>
          {p.name}
          <i />
        </h1>
        <div className="tech role">{tr(p.role)}</div>
        <p>{tr(p.bio)}</p>
        <div className="buttons">
          {tr(p.resume) ? (
            <a className="btn primary" href={tr(p.resume)} download>
              <Download />
              {t("ดาวน์โหลด Resume", "Download Resume")}
            </a>
          ) : (
            projects && (
              <a className="btn primary" href="#projects">
                {t("ดูโปรเจกต์", "View projects")}
                <ArrowRight />
              </a>
            )
          )}
          <GitHub url={p.github} />
        </div>
      </div>
      <Portrait src={p.photo} en={en} animation={animation} />
    </div>
  );
}
export function Timeline({ items, lang }: { items: Milestone[]; lang: Lang }) {
  const { t, tr } = locale(lang);
  if (!items.length) return null;
  return (
    <ol className="timeline">
      {items.map((x) => {
        const work = x.kind === "work",
          Icon = work ? BriefcaseBusiness : GraduationCap;
        return (
          <li key={x.id}>
            <div className="marker">
              <Icon size={18} />
            </div>
            <div>
              <small>
                {work ? t("การทำงาน", "Work") : t("มหาวิทยาลัย", "University")}
              </small>
              <time>{tr(x.period)}</time>
            </div>
            <div>
              <strong>{tr(x.title)}</strong>
              {tr(x.org)}
              {tr(x.description) && <p>{tr(x.description)}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
export function About({ profile: p, lang }: Props) {
  const { tr } = locale(lang);
  return (
    <div className="about">
      <div className="about-grid">
        <div>
          {tr(p.about) && <p>{tr(p.about)}</p>}
          {tr(p.education) && (
            <p className="education">
              <GraduationCap size={24} aria-hidden />
              {tr(p.education)}
            </p>
          )}
          {p.skills.length > 0 && (
            <div data-perch="about">
              <TechStack groups={p.skills} />
            </div>
          )}
        </div>
        <img
          className="about-photo"
          data-perch="photo"
          alt={p.name}
          src={p.aboutPhoto || p.photo || "/profile.webp"}
          loading="lazy"
        />
      </div>
      <Timeline items={p.timeline} lang={lang} />
    </div>
  );
}
