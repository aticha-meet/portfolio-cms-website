import { auth, demo, web, message } from "../client";
import {
  House,
  Folder,
  BriefcaseBusiness,
  CalendarDays,
  Tags,
  Trash2,
  User,
  Info,
  Layers,
  Mail,
  PanelsTopLeft,
  Images,
  Settings,
  LogOut,
  ExternalLink,
  PanelLeft,
  Sun,
  Moon,
} from "lucide-react";
import { useEffect, useState } from "react";
export const groups = ["projects", "experience", "activities"] as const;
const menus = [
  {
    title: "เนื้อหาเว็บไซต์",
    links: [
      ["dashboard", "ภาพรวม", House],
      ["projects", "โปรเจกต์", Folder],
      ["experience", "ประสบการณ์", BriefcaseBusiness],
      ["activities", "กิจกรรม", CalendarDays],
      ["categories", "หมวดหมู่", Tags],
      ["trash", "ถังขยะ", Trash2],
    ],
  },
  {
    title: "ข้อมูลส่วนตัว",
    links: [
      ["profile", "โปรไฟล์", User],
      ["about", "เกี่ยวกับฉัน", Info],
      ["skills", "Tech Stack", Layers],
      ["contact", "ติดต่อ", Mail],
    ],
  },
  {
    title: "จัดการเว็บไซต์",
    links: [
      ["layout", "จัดหน้าเว็บ", PanelsTopLeft],
      ["media", "คลังไฟล์", Images],
      ["settings", "ตั้งค่า", Settings],
    ],
  },
] as const;
export const tabs: Record<string, string> = {
  ...Object.fromEntries(menus.flatMap((m) => m.links.map(([k, v]) => [k, v]))),
  all: "เนื้อหาทั้งหมด",
  drafts: "แบบร่าง",
};
export type Go = (tab: string, id?: string) => void;
export function Sidebar({
  tab,
  go,
  name,
  children,
}: {
  tab: string;
  go: Go;
  name: string;
  children: React.ReactNode;
}) {
  const [small, collapse] = useState(false),
    [drawer, open] = useState(false),
    [dark, theme] = useState(false);
  useEffect(() => {
    theme(localStorage.adminTheme === "dark");
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") open(false);
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  function nav(k: string) {
    open(false);
    go(k);
  }
  return (
    <main
      className={[
        small ? "collapsed" : "",
        drawer ? "drawer" : "",
        dark ? "night" : "",
      ].join(" ")}
    >
      {drawer && (
        <button
          className="veil"
          aria-label="ปิดเมนู"
          onClick={() => open(false)}
        />
      )}
      <aside>
        <button className="brand" onClick={() => nav("dashboard")}>
          <img src="/logo.png" alt="" />
          <b>{name} CMS</b>
        </button>
        {menus.map((m) => (
          <div key={m.title} className="navgroup">
            <small>{m.title}</small>
            {m.links.map(([k, v, Icon]) => (
              <button
                title={v}
                key={k}
                onClick={() => nav(k)}
                className={tab === k ? "selected" : ""}
              >
                <Icon size={19} />
                <span>{v}</span>
              </button>
            ))}
          </div>
        ))}
        {!demo && (
          <button onClick={() => auth?.auth.signOut()}>
            <LogOut size={18} /> ออกจากระบบ
          </button>
        )}
      </aside>
      <section className="workspace">
        <header className="top">
          <button
            className="bare"
            aria-label="เมนู"
            onClick={() =>
              matchMedia("(max-width: 840px)").matches
                ? open(!drawer)
                : collapse(!small)
            }
          >
            <PanelLeft size={21} />
          </button>
          <h1>
            {tabs[tab]}
            {tab === "dashboard" ? " (Dashboard)" : ""}
          </h1>
          <a
            className="external"
            href={web}
            target="_blank"
            rel="noreferrer"
            aria-label="เปิดเว็บไซต์"
          >
            <ExternalLink size={17} />
            <span>เปิดเว็บไซต์</span>
          </a>
          <button
            className="bare"
            aria-label="เปลี่ยนธีม"
            onClick={() => {
              localStorage.adminTheme = dark ? "light" : "dark";
              theme(!dark);
            }}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <button
            className="avatar"
            title="โปรไฟล์"
            onClick={() => nav("profile")}
          >
            <img src="/logo.png" alt="โปรไฟล์" />
          </button>
        </header>
        <div className="panel">{children}</div>
      </section>
    </main>
  );
}
export function Login({
  notice,
  tell,
}: {
  notice: string;
  tell: (v: string) => void;
}) {
  return (
    <div className="login">
      <img width={64} height={64} src="/logo.png" alt="" />
      <h1>Portfolio CMS</h1>
      <p>
        {notice ||
          (demo
            ? "กำลังโหลด…"
            : auth
              ? "สำหรับเจ้าของเว็บไซต์"
              : "ตั้งค่า Supabase เพื่อเปิด Google Login")}
      </p>
      {auth && (
        <button
          className="save"
          onClick={async () => {
            try {
              const { error } = await auth!.auth.signInWithOAuth({
                provider: "google",
                options: {
                  redirectTo: location.origin,
                  queryParams: { prompt: "select_account" },
                },
              });
              if (error) tell(error.message);
            } catch (e) {
              tell(message(e));
            }
          }}
        >
          เข้าสู่ระบบด้วย Google
        </button>
      )}
      {auth && notice && (
        <button
          onClick={async () => {
            await auth!.auth.signOut({ scope: "local" });
            tell("");
          }}
        >
          ออกจากระบบและเปลี่ยนบัญชี
        </button>
      )}
    </div>
  );
}
