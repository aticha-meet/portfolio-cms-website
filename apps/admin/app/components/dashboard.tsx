import { useState } from "react";
import {
  ChevronRight,
  ChevronDown,
  Plus,
  SquareCheck,
  List,
  Square,
  PenLine,
} from "lucide-react";
import { groups, tabs, type Go } from "./navigation";
import type { Site, Entry } from "../../../../shared/model";
import { assetUrl } from "../client";
import PixelIcon from "../../../../shared/icon-set";
export function NewEntry({ go }: { go: Go }) {
  const [open, toggle] = useState(false);
  return (
    <div
      className="split"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
      }}
    >
      <button className="primary" onClick={() => go("projects", "new")}>
        <Plus size={20} /> เพิ่มรายการ
      </button>
      <button
        className="primary"
        aria-label="เลือกประเภท"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <ChevronDown size={18} />
      </button>
      {open && (
        <div className="flyout">
          {groups.map((k) => (
            <button key={k} onClick={() => go(k, "new")}>
              <PixelIcon name={k} />
              {tabs[k]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
export function nameOf(e: Entry) {
  return e.title.th || e.title.en || "ยังไม่ได้ตั้งชื่อ";
}
export function Thumb({ item }: { item: Entry }) {
  if (item.kind === "experience" && item.companyLogo)
    return <img className="thumb company-logo" src={assetUrl(item.companyLogo)} alt="" />;
  return item.cover ? (
    <img
      className="thumb"
      style={item.kind === "activities" ? { objectFit: "contain" } : undefined}
      src={assetUrl(item.cover)}
      alt=""
    />
  ) : (
    <span className="thumb placeholder">
      <PixelIcon name={item.kind} />
    </span>
  );
}
export function Status({ item: e }: { item: Entry }) {
  return (
    <span
      className={
        "status " + (e.trashed ? "removed" : e.published ? "live" : "draft")
      }
    >
      {e.trashed ? "ถังขยะ" : e.published ? "เผยแพร่" : "แบบร่าง"}
    </span>
  );
}
export function Locales({ item: e }: { item: Entry }) {
  const languages = (["th", "en"] as const).filter(
    (lang) =>
      e.title[lang].trim() &&
      (["description", "body", "org", "period"] as const).every(
        (k) => !(e[k].th || e[k].en) || e[k][lang].trim(),
      ),
  );
  return (
    <span className="locales" title="ภาษาที่กรอกครบ">
      {languages.join(" / ").toUpperCase() || "—"}
    </span>
  );
}
export function dateOf(e: Entry) {
  return e.updatedAt
    ? new Date(e.updatedAt).toLocaleString("th-TH", {
        day: "numeric",
        month: "short",
        year: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
}
export function Dashboard({ site, go }: { site: Site; go: Go }) {
  const rows = site.entries
    .filter((e) => !e.trashed)
    .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  const p = site.profile;
  const checks: [string, string, string, boolean][] = [
    [
      "profile",
      "อัปโหลดเรซูเม่",
      "เพิ่มไฟล์ PDF สำหรับดาวน์โหลด",
      !!(p.resume.th || p.resume.en),
    ],
    [
      "profile",
      "ตั้งค่าโปรไฟล์",
      "รูปโปรไฟล์และคำแนะนำตัว",
      !!(p.photo && (p.bio.th || p.bio.en)),
    ],
    ["skills", "เพิ่ม Tech Stack", "เครื่องมือและเทคโนโลยีที่ใช้", !!p.skills.length],
    [
      "about",
      "เขียนเกี่ยวกับฉัน",
      "แนะนำตัวและประวัติการศึกษา",
      !!((p.about.th || p.about.en) && (p.education.th || p.education.en)),
    ],
    [
      "contact",
      "ตรวจสอบอีเมล",
      "เปลี่ยนจากอีเมลตัวอย่าง",
      !!p.email && !p.email.endsWith("@example.com"),
    ],
    [
      "projects",
      "เพิ่มรูปปกโปรเจกต์",
      "แสดงรูปบนการ์ดผลงาน",
      rows.some((e) => e.kind === "projects") &&
        rows.every((e) => e.kind !== "projects" || !!e.cover),
    ],
  ];
  return (
    <>
      <div className="welcome">
        <div className="wave" aria-hidden />
        <div>
          <h2>
            สวัสดี {p.name} <span>✦</span>
          </h2>
          <p>จัดการเนื้อหาเว็บไซต์พอร์ตโฟลิโอของคุณ</p>
        </div>
        <NewEntry go={go} />
      </div>
      <div className="stats">
        {([...groups, "drafts"] as const).map((k) => (
          <button key={k} onClick={() => go(k)}>
            <PixelIcon name={k === "drafts" ? "contact" : k} />
            <span>
              {tabs[k]}
              <b>
                {
                  rows.filter((e) =>
                    k === "drafts" ? !e.published : e.kind === k,
                  ).length
                }
              </b>
            </span>
            <ChevronRight size={18} />
          </button>
        ))}
      </div>
      <div className="dashboard">
        <div className="box recent">
          <div className="boxhead">
            <List />
            เนื้อหาล่าสุด
            <button className="bare" onClick={() => go("all")}>
              ดูทั้งหมด <ChevronRight size={16} />
            </button>
          </div>
          <div className="recent-row caption">
            <span>ชื่อรายการ</span>
            <span>สถานะ</span>
            <span>ภาษา</span>
            <span>แก้ไขล่าสุด</span>
          </div>
          {rows.slice(0, 6).map((e) => (
            <button
              className="recent-row"
              key={e.id}
              onClick={() => go(e.kind, e.id)}
            >
              <span className="entryTitle">
                <Thumb item={e} />
                <span>
                  {nameOf(e)}
                  <small>{tabs[e.kind]}</small>
                </span>
              </span>
              <Status item={e} />
              <Locales item={e} />
              <time>{dateOf(e)}</time>
              <PenLine size={17} />
            </button>
          ))}
          {!rows.length && <p>ยังไม่มีเนื้อหา</p>}
        </div>
        <div className="box checklist">
          <div className="boxhead">
            <SquareCheck />
            ตั้งค่าเว็บไซต์{" "}
            <small>
              {checks.filter((c) => c[3]).length} / {checks.length}
            </small>
          </div>
          {checks.map(([k, title, desc, done]) => (
            <button key={title} onClick={() => go(k)}>
              {done ? <SquareCheck color="var(--green)" /> : <Square />}
              <span>
                {title}
                <small>{desc}</small>
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
          <div className="sit" aria-hidden />
        </div>
      </div>
    </>
  );
}
