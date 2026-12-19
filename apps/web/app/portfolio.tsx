import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Site, Section, Entry, Lang } from "../../../shared/model";
import PixelIcon from "../../../shared/icon-set";
import { locale } from "./components/locale";
import { Header } from "./components/header";
import { Hero, About } from "./components/profile";
import { Contact } from "./components/contact";
import { Detail } from "./components/detail";
import { EntryList } from "./components/entries";
function SectionHeading({
  name,
  lang,
  expanded,
}: {
  name: Section;
  lang: Lang;
  expanded: boolean;
}) {
  const { title, t, home } = locale(lang);
  return (
    <div className="heading">
      <h2>
        <PixelIcon name={name} />
        {title(name)}
      </h2>
      <hr />
      {!expanded && name !== "contact" && name !== "about" && (
        <a href={home + name}>
          {t("ดูทั้งหมด", "View all")}
          <ArrowRight size={19} />
        </a>
      )}
    </div>
  );
}
export default function Portfolio({
  site,
  lang,
  section,
  item,
}: {
  site: Site;
  lang: Lang;
  section?: Section;
  item?: Entry;
}) {
  const { title, t, home } = locale(lang);
  const { email, github, social, contactMessage } = site.profile;
  const visible = site.sections.filter(
    (s) =>
      s.visible &&
      (s.key !== "contact" ||
        email ||
        github ||
        social ||
        contactMessage.th ||
        contactMessage.en),
  );
  return (
    <>
      <Header
        name={site.profile.name}
        visible={visible}
        section={section}
        id={item?.id}
        lang={lang}
      />
      <main className="wrap">
        {!section ? (
          site.preferences.hero && (
            <Hero
              animation={site.preferences.animation}
              profile={site.profile}
              lang={lang}
              projects={visible.some((s) => s.key === "projects")}
            />
          )
        ) : (
          <a
            className="back"
            href={item ? home + section : home + "#" + section}
          >
            <ArrowLeft />
            {item ? title(section) : t("หน้าแรก", "Home")}
          </a>
        )}
        {item ? (
          <Detail item={item} entries={site.entries} lang={lang} />
        ) : (
          visible
            .filter((s) => !section || s.key === section)
            .map(({ key }) => (
              <section key={key} id={key}>
                <SectionHeading name={key} lang={lang} expanded={!!section} />
                {key === "about" ? (
                  <About profile={site.profile} lang={lang} />
                ) : key === "contact" ? (
                  <Contact profile={site.profile} lang={lang} />
                ) : (
                  <EntryList
                    limit={site.preferences.limits[key]}
                    kind={key}
                    entries={site.entries.filter((x) => x.kind === key)}
                    expanded={!!section}
                    lang={lang}
                  />
                )}
              </section>
            ))
        )}
      </main>
    </>
  );
}
