"use client";
import { useState } from "react";
import { locale } from "./locale";
import type { Entry, Lang } from "../../../../shared/model";
import { Tags } from "../../../../shared/tags";
import { CompanyLogo } from "../../../../shared/company-logo";
export function EntryCard({ entry: x, lang }: { entry: Entry; lang: Lang }) {
  const { tr, href } = locale(lang),
    key = x.kind;
  return (
    <a href={href(x)}>
      {key === "experience" ? (
        <>
          <div className="experience-period">
            <CompanyLogo item={x} size={52} />
            <time>{tr(x.period)}</time>
          </div>
          <div className="experience-role">
            <span>
              <strong>{tr(x.title)}</strong>
              {tr(x.org)}
            </span>
          </div>
          <span>{tr(x.description)}</span>
        </>
      ) : (
        <>
          {x.cover ? (
            <img src={x.cover} alt="" />
          ) : key === "activities" ? (
            <span className="award">
              {x.category === "Competition" ? "🏆" : "🌱"}
            </span>
          ) : null}
          <div>
            <strong>{tr(x.title)}</strong>
            {tr(x.description) || tr(x.org)}
            {x.tags || x.technologies?.length ? (
              <Tags value={[...(x.technologies ?? []), x.tags].join(",")} />
            ) : (
              <small className="tech">{tr(x.period)}</small>
            )}
          </div>
        </>
      )}
    </a>
  );
}
export function EntryList({
  kind: key,
  entries,
  lang,
  expanded: section,
  limit,
}: {
  kind: Entry["kind"];
  entries: Entry[];
  lang: Lang;
  expanded: boolean;
  limit: number;
}) {
  const [filter, choose] = useState("");
  const { t } = locale(lang);
  const list = entries.filter((e) => e.kind === key);
  const categories = [...new Set(list.map((e) => e.category).filter(Boolean))];
  const shown = section
    ? list.filter((e) => !filter || filter === e.category)
    : list.sort((a, b) => +b.featured - +a.featured).slice(0, limit);
  return (
    <>
      {section && categories.length > 0 && (
        <div className="buttons filters">
          {["", ...categories].map((c) => (
            <button
              key={c}
              className={c === filter ? "btn primary" : "btn"}
              onClick={() => choose(c)}
            >
              {c || t("ทั้งหมด", "All")}
            </button>
          ))}
        </div>
      )}
      <div className={key} data-perch={section ? undefined : key}>
        {shown.map((x) => (
          <EntryCard key={x.id} entry={x} lang={lang} />
        ))}
      </div>
    </>
  );
}
