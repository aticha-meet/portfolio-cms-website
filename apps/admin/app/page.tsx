"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { api, auth, demo, message } from "./client";
import { Sidebar, tabs, groups, Login } from "./components/navigation";
import { Dashboard } from "./components/dashboard";
import { EntryList } from "./components/list";
import { EntryForm } from "./components/entries";
import { Media } from "./media";
import {
  ProfileForm,
  CategoriesForm,
  ContactForm,
} from "./components/settings";
import { TimelineForm } from "./components/timeline";
import { Skills } from "./components/about-fields";
import { LayoutForm, General } from "./components/layout-manager";
import type { Site, Entry, Lang } from "../../../shared/model";
import type { Change } from "../../../shared/changes";
import { blank } from "../../../shared/model";

function route() {
  const [, key, id] = location.pathname.split("/");
  return {
    tab: Object.hasOwn(tabs, key) ? key : "dashboard",
    id: groups.some((k) => k === key) ? id || "" : "",
  };
}
export default function Admin() {
  const [site, replace] = useState<Site>(),
    [working, setWorking] = useState<Site>(),
    [{ tab, id }, navigate] = useState({ tab: "dashboard", id: "" }),
    [lang, setLang] = useState<Lang>("th"),
    [notice, tell] = useState(""),
    [busy, wait] = useState(false),
    [dirty, mark] = useState(false);
  const [editorKey, nextEditor] = useState(0);
  const pending = useRef(false),
    saved = useRef<Site | undefined>(undefined);
  useEffect(() => {
    navigate(route());
    let mounted = true,
      account = "",
      generation = 0;
    async function load() {
      const seq = ++generation;
      try {
        const { data } = await api.get<Site>("/site");
        if (mounted && seq === generation) {
          saved.current = data;
          replace(data);
          tell("");
        }
      } catch (e) {
        if (mounted) tell(message(e));
      }
    }
    if (demo) void load();
    const listener = auth?.auth.onAuthStateChange((event, session) => {
      if (!session) {
        generation++;
        account = "";
        saved.current = undefined;
        replace(undefined);
        setWorking(undefined);
        mark(false);
      } else if (account !== session.user.id) {
        account = session.user.id;
        queueMicrotask(load);
      }
    });
    return () => {
      mounted = false;
      listener?.data.subscription.unsubscribe();
    };
  }, []);
  const transition = useCallback(
    (next: { tab: string; id: string }) => {
      if (
        pending.current ||
        (dirty && !confirm("ออกจากหน้านี้และทิ้งการเปลี่ยนแปลงที่ยังไม่บันทึก?"))
      )
        return false;
      setWorking(undefined);
      mark(false);
      tell("");
      nextEditor((n) => n + 1);
      navigate(next);
      window.scrollTo(0, 0);
      return true;
    },
    [dirty],
  );
  const path = (tab: string, id: string) =>
    "/" + (tab === "dashboard" ? "" : tab) + (id ? "/" + id : "");
  function go(tab: string, id = "") {
    if (transition({ tab, id })) history.pushState(null, "", path(tab, id));
  }
  useEffect(() => {
    const pop = () => {
      if (!transition(route())) history.pushState(null, "", path(tab, id));
    };
    function warn(e: BeforeUnloadEvent) {
      if (dirty || pending.current) e.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    window.addEventListener("popstate", pop);
    return () => {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("popstate", pop);
    };
  }, [tab, id, dirty, transition]);

  const commit = useCallback(async (change: Change) => {
    if (!saved.current || pending.current) return false;
    pending.current = true;
    wait(true);
    tell("");
    try {
      const { data } = await api.patch<Site>("/site", {
        ...change,
        revision: saved.current.revision,
      });
      saved.current = data;
      replace(data);
      tell("บันทึกแล้ว");
      return true;
    } catch (e) {
      tell(message(e));
      return false;
    } finally {
      pending.current = false;
      wait(false);
    }
  }, []);
  const confirmId = useCallback((key: string, itemId: string) => {
    history.replaceState(null, "", path(key, itemId));
    navigate({ tab: key, id: itemId });
  }, []);
  useEffect(() => {
    if (notice !== "บันทึกแล้ว") return;
    const timer = setTimeout(() => tell(""), 2400);
    return () => clearTimeout(timer);
  }, [notice]);
  if (!site) return <Login notice={notice} tell={tell} />;
  const value = working || site;
  function update(fn: (s: Site) => void) {
    setWorking((s) => {
      const copy = structuredClone(s || site!);
      fn(copy);
      return copy;
    });
    mark(true);
    tell("");
  }
  async function save() {
    const { entries, revision, ...settings } = value;
    const assignments = entries
      .filter((x, i) => x.category !== site!.entries[i]?.category)
      .map(({ id, category }) => ({ id, category }));
    if (await commit({ action: "settings", settings, assignments })) {
      setWorking(undefined);
      mark(false);
    }
  }
  const props = { site: value, update },
    language = { lang, setLang };
  const current =
    id === "new"
      ? blank(tab as Entry["kind"], "new")
      : site.entries.find((e) => e.id === id && e.kind === tab && !e.trashed);
  function content() {
    if (tab === "dashboard") return <Dashboard site={site!} go={go} />;
    if (tab === "media") return <Media site={site!} />;
    if (id)
      return current ? (
        <EntryForm
          key={editorKey}
          initial={current}
          site={site!}
          mark={mark}
          busy={busy}
          commit={commit}
          confirmId={confirmId}
          go={go}
          {...language}
        />
      ) : (
        <button onClick={() => go(tab)}>ไม่พบรายการ · กลับไปที่รายการ</button>
      );
    if (["all", "drafts", "trash", ...groups].includes(tab))
      return (
        <EntryList
          key={tab}
          tab={tab}
          site={site!}
          go={go}
          commit={commit}
          busy={busy}
        />
      );
    return (
      <>
        <div className="page-actions">
          <h2>{tabs[tab]}</h2>
          <button className="primary" disabled={!dirty || busy} onClick={save}>
            บันทึกการเปลี่ยนแปลง
          </button>
        </div>
        <fieldset
          disabled={busy}
          className={tab === "layout" ? "layout-form" : "box form"}
        >
          {tab === "layout" ? (
            <LayoutForm {...props} />
          ) : tab === "profile" ? (
            <ProfileForm {...props} {...language} />
          ) : tab === "contact" ? (
            <ContactForm {...props} {...language} />
          ) : tab === "about" ? (
            <TimelineForm
              profile={value.profile}
              update={update}
              {...language}
            />
          ) : tab === "skills" ? (
            <Skills profile={value.profile} update={update} />
          ) : tab === "categories" ? (
            <CategoriesForm {...props} />
          ) : (
            <General {...props} {...language} />
          )}
        </fieldset>
      </>
    );
  }
  return (
    <Sidebar tab={tab} go={go} name={site.profile.name}>
      {notice && (
        <button
          className={"toast " + (notice === "บันทึกแล้ว" ? "" : "error")}
          role="status"
          onClick={() => tell("")}
        >
          {notice} ×
        </button>
      )}
      <div key={tab + (id ? "editing" : "")}>{content()}</div>
    </Sidebar>
  );
}
