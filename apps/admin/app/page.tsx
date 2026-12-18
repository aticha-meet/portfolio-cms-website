"use client";
import { useEffect, useState } from "react";
import { api, auth, demo, message } from "./client";
import { Media } from "./media";
import { Sidebar, tabs, Login } from "./components/navigation";
import { EntryList, EntryForm } from "./components/entries";
import {
  LayoutForm,
  ProfileForm,
  CategoriesForm,
  ContactForm,
} from "./components/settings";
import { TimelineForm } from "./components/timeline";
import type { Lang, Site, Entry } from "../../../shared/model";
export default function Admin() {
  const [site, replace] = useState<Site>(),
    [tab, go] = useState("layout"),
    [lang, setLang] = useState<Lang>("th"),
    [id, select] = useState(""),
    [notice, tell] = useState(""),
    [dirty, mark] = useState(false),
    [busy, wait] = useState(false);
  useEffect(() => {
    async function load() {
      try {
        const { data } = await api.get("/site");
        replace(data);
        tell("");
      } catch (e) {
        tell(message(e));
      }
    }
    if (demo) void load();
    else if (auth) {
      const { data } = auth.auth.onAuthStateChange((event, s) => {
        if (!s) replace(undefined);
        else if (event === "INITIAL_SESSION" || event === "SIGNED_IN")
          setTimeout(
            () =>
              replace((old) => {
                if (!old) void load();
                return old;
              }),
            0,
          );
      });
      return () => data.subscription.unsubscribe();
    }
  }, []);
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (dirty) e.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (!site) return <Login notice={notice} tell={tell} />;
  const current = site.entries.find((e) => e.id === id);
  function update(fn: (s: Site) => void) {
    replace((s) => {
      const next = structuredClone(s!);
      fn(next);
      return next;
    });
    mark(true);
    tell("");
  }

  async function save() {
    wait(true);
    try {
      const { data } = await api.put("/site", site);
      replace(data);
      mark(false);
      tell("บันทึกแล้ว");
    } catch (e) {
      tell(message(e));
    } finally {
      wait(false);
    }
  }

  const props = { site, update },
    language = { lang, setLang };
  return (
    <main>
      <Sidebar
        tab={tab}
        go={(k) => {
          select("");
          go(k);
        }}
      />
      <div className="panel">
        <header>
          <h1>{tabs[tab]}</h1>
          <span role="status">{notice || (dirty ? "ยังไม่ได้บันทึก" : "")}</span>
          <button className="save" disabled={busy || !dirty} onClick={save}>
            {busy ? "กำลังบันทึก" : "บันทึกทั้งหมด"}
          </button>
        </header>
        <fieldset disabled={busy}>
          {tab === "media" ? (
            <Media dirty={dirty} />
          ) : tab === "profile" ? (
            <ProfileForm {...props} {...language} />
          ) : tab === "contact" ? (
            <ContactForm {...props} {...language} />
          ) : tab === "layout" ? (
            <LayoutForm {...props} />
          ) : tab === "categories" ? (
            <CategoriesForm {...props} />
          ) : tab === "about" ? (
            <TimelineForm
              profile={site.profile}
              update={update}
              {...language}
            />
          ) : current ? (
            <EntryForm
              key={id}
              current={current}
              select={select}
              {...props}
              {...language}
            />
          ) : (
            <EntryList
              {...props}
              select={select}
              lang={lang}
              tab={tab as Entry["kind"]}
            />
          )}
        </fieldset>
      </div>
    </main>
  );
}
