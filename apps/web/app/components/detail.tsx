import { ArrowRight } from "lucide-react";
import { locale } from "./locale";
import type { Entry, Lang } from "../../../../shared/model";
import { Tags } from "../../../../shared/tags";
import { CompanyLogo } from "../../../../shared/company-logo";
export function Detail({
  item,
  entries,
  lang,
}: {
  item: Entry;
  entries: Entry[];
  lang: Lang;
}) {
  const { tr, href, title } = locale(lang);
  return (
    <article>
      <h1 className={item.kind === "experience" && item.companyLogo ? "role-title" : undefined}>
        <CompanyLogo item={item} size={64} />
        {tr(item.title)}
      </h1>
      <b className="tech">
        {[tr(item.org), tr(item.period)].filter(Boolean).join(" · ")}
      </b>
      <Tags value={[...(item.technologies ?? []), item.tags].join(",")} />
      <p>{tr(item.description)}</p>
      {item.cover && <img src={item.cover} alt="" />}
      <div dangerouslySetInnerHTML={{ __html: tr(item.body) }} />
      {item.gallery.map((src, i) => (
        <img key={i} src={src} alt={tr(item.title)} />
      ))}
      <div className="buttons">
        {item.github && (
          <a className="btn" href={item.github}>
            GitHub
          </a>
        )}
        {item.demo && (
          <a className="btn primary" href={item.demo}>
            Demo
          </a>
        )}
      </div>
      {entries
        .filter(
          (e) => item.related.includes(e.id) || e.related.includes(item.id),
        )
        .map((e) => (
          <a key={e.id} className="back" href={href(e)}>
            {title(e.kind)} · {tr(e.title)}
            <ArrowRight />
          </a>
        ))}
    </article>
  );
}
