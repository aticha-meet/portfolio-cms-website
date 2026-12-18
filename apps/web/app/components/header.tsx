"use client";
import { useEffect, useState } from "react";
import { Moon, Sun, Menu, X } from "lucide-react";
import type { Section, Site, Lang } from "../../../../shared/model";
import { locale } from "./locale";
export function Header({
  name,
  visible,
  section,
  id,
  lang,
}: {
  name: string;
  visible: Site["sections"];
  section?: Section;
  id?: string;
  lang: Lang;
}) {
  const { en, t, title, home } = locale(lang);
  const [dark, setDark] = useState(false),
    [open, show] = useState(false),
    [active, mark] = useState("");
  useEffect(() => {
    document.documentElement.lang = lang;
    setDark(document.documentElement.dataset.theme === "dark");
    function update() {
      if (
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 2
      ) {
        mark(visible.at(-1)?.key || "");
        return;
      }
      mark(
        Array.from(document.querySelectorAll("section"))
          .filter((el) => el.getBoundingClientRect().top < 180)
          .pop()?.id || "",
      );
    }
    update();
    window.addEventListener("scroll", update);
    return () => window.removeEventListener("scroll", update);
  }, [lang, visible]);

  return (
    <header>
      <div className="wrap top">
        <a className="logo" href={home}>
          <img src="/logo.png" alt="" />
          {name}.dev
        </a>
        <nav className={open ? "open" : ""} onClick={() => show(false)}>
          <a href={home} className={!section && !active ? "current" : ""}>
            {t("หน้าแรก", "Home")}
          </a>
          {visible.map(({ key }) => (
            <a
              className={(section || active) === key ? "current" : ""}
              key={key}
              href={home + "#" + key}
            >
              {key === "activities" ? t("กิจกรรม", "Activities") : title(key)}
            </a>
          ))}
        </nav>
        <div className="tools">
          <a
            href={(en ? "/" : "/en/") + [section, id].filter(Boolean).join("/")}
            aria-label={t("English", "ภาษาไทย")}
          >
            <b className={!en ? "accent" : ""}>TH</b> /{" "}
            <b className={en ? "accent" : ""}>EN</b>
          </a>
          <button
            aria-label={t("เปลี่ยนธีม", "Toggle theme")}
            onClick={() => {
              document.documentElement.dataset.theme = localStorage.theme = dark
                ? "light"
                : "dark";
              setDark(!dark);
            }}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <button
            className="menu"
            aria-label="Menu"
            onClick={() => show(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
