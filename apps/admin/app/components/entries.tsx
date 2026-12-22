import { useState, useRef, useEffect, useCallback } from "react";
import { pick, type Entry, type Site } from "../../../../shared/model";
import { Languages, Field, type LanguageProps } from "./controls";
import { Editor, Upload } from "../editor";
import { ImagePicker } from "../media";
import { Tags } from "../../../../shared/tags";
import { CompanyLogo } from "../../../../shared/company-logo";
import { TagField } from "./tags";
import { Sortable } from "./sortable";
import { assetUrl } from "../client";
import type { Commit } from "./list";
import type { Go } from "./navigation";
import { Status, Locales, nameOf } from "./dashboard";
import { ArrowLeft, Eye, Save } from "lucide-react";

type Props = LanguageProps & {
  initial: Entry;
  site: Site;
  go: Go;
  busy: boolean;
  commit: Commit;
  mark: (dirty: boolean) => void;
  confirmId: (kind: string, id: string) => void;
};
export function EntryForm({
  initial,
  site,
  lang,
  setLang,
  go,
  commit,
  mark,
  busy,
  confirmId,
}: Props) {
  const [item, set] = useState(() =>
    initial.id === "new" ? { ...initial, id: crypto.randomUUID() } : initial,
  );
  const [dirty, flag] = useState(false),
    [preview, show] = useState(false);
  const [failed, setFailed] = useState(false);
  const edits = useRef(0);
  const { entries, categories } = site;
  const tr = (v: Entry["title"]) => pick(v, lang);
  function edit(fn: (e: Entry) => void) {
    setFailed(false);
    edits.current++;
    set((old) => {
      const copy = structuredClone(old);
      fn(copy);
      return copy;
    });
    mark(true);
    flag(true);
  }
  const save = useCallback(
    async (publish = false) => {
      const version = edits.current;
      if (await commit({ action: publish ? "publish" : "draft", item })) {
        if (initial.id === "new") confirmId(item.kind, item.id);
        if (version === edits.current) {
          setFailed(false);
          mark(false);
          flag(false);
        }
        if (publish) set((prev) => ({ ...prev, published: true }));
      } else if (version === edits.current) setFailed(true);
    },
    [item, commit, initial.id, mark, confirmId],
  );
  useEffect(() => {
    if (!dirty || item.published) return;
    const timer = setTimeout(() => void save(), 5000);
    return () => clearTimeout(timer);
  }, [dirty, item.published, save]);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty && !busy) {
          if (!item.published) void save();
          else if (confirm("อัปเดตและเผยแพร่การแก้ไขบนเว็บไซต์?")) void save(true);
        }
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [save, dirty, item.published, busy]);
  const tech = item.technologies || [];
  const options = site.profile.skills.flatMap((g) => g.items);
  const extras = tech.filter((t) => !options.includes(t));
  function techButton(t: string) {
    return (
      <button
        key={t}
        aria-pressed={tech.includes(t)}
        onClick={() =>
          edit(
            (e) =>
              (e.technologies = tech.includes(t)
                ? tech.filter((x) => x !== t)
                : [...tech, t]),
          )
        }
      >
        {t}
      </button>
    );
  }
  return (
    <>
      <div className="page-actions edit-actions">
        <button onClick={() => go(item.kind)}>
          <ArrowLeft /> รายการ
        </button>
        <Status item={item} />
        <small>
          {busy
            ? "กำลังบันทึก…"
            : failed
              ? "ยังไม่บันทึก · กรุณาตรวจสอบข้อมูล"
              : item.published
                ? dirty
                  ? "ยังไม่เผยแพร่การแก้ไข"
                  : "ออนไลน์"
                : dirty
                  ? "บันทึกอัตโนมัติเมื่อหยุดพิมพ์ 5 วินาที"
                  : initial.id === "new"
                    ? "เริ่มพิมพ์เพื่อบันทึกร่าง"
                    : "บันทึกแล้ว"}
        </small>
        <button onClick={() => show(!preview)}>
          <Eye />
          {preview ? "แก้ไข" : "ดูตัวอย่าง"}
        </button>
        {!item.published && (
          <button
            disabled={busy || !dirty}
            onClick={() => save()}
            title="Ctrl + S"
          >
            <Save /> บันทึกแบบร่าง
          </button>
        )}
        <button
          className="primary"
          disabled={busy || (item.published && !dirty)}
          onClick={() => save(true)}
        >
          {item.published ? "อัปเดตและเผยแพร่" : "เผยแพร่"}
        </button>
      </div>
      {preview ? (
        <article className="box form">
          <Languages lang={lang} setLang={setLang} />
          <div className="row">
            <CompanyLogo item={item} resolve={assetUrl} />
            <h2>{tr(item.title)}</h2>
          </div>
          <small>
            {[tr(item.org), tr(item.period), item.category]
              .filter(Boolean)
              .join(" · ")}
          </small>
          <Tags value={[item.tags, ...tech].join(",")} />
          {item.cover && <img src={assetUrl(item.cover)} alt="" />}
          <p>{tr(item.description)}</p>
          <Editor
            key={"preview" + lang}
            value={tr(item.body)}
            onChange={() => {}}
            readOnly
          />
          {item.gallery.map((src, i) => (
            <img key={i} src={assetUrl(src)} alt="" />
          ))}
          {(["github", "demo"] as const).map(
            (k) =>
              /^https?:\/\//i.test(item[k]) && (
                <a key={k} href={item[k]} rel="noreferrer" target="_blank">
                  {k}
                </a>
              ),
          )}
        </article>
      ) : (
        <div className="editor-grid">
          <div className="box form">
            <div className="row">
              <Languages lang={lang} setLang={setLang} />
              <Locales item={item} />
            </div>
            {(["title", "org", "period", "description"] as const).map(
              (k, i) => (
                <Field
                  key={k}
                  name={
                    ["ชื่อเรื่อง", "องค์กร / สถานที่", "ช่วงเวลา", "คำอธิบาย"][i] +
                    " · " +
                    lang
                  }
                  value={item[k][lang]}
                  long={k === "description"}
                  set={(v) => edit((e) => (e[k][lang] = v))}
                />
              ),
            )}
            <b>รายละเอียด · {lang}</b>
            <Editor
              key={lang}
              value={item.body[lang]}
              onChange={(v) => edit((e) => (e.body[lang] = v))}
            />
            <h3>แกลเลอรี</h3>
            <Sortable
              items={item.gallery}
              identify={(src, i) => src + i}
              change={(rows) => edit((e) => (e.gallery = rows))}
              render={(src, i) => (
                <>
                  <img
                    className="thumb"
                    style={{ objectFit: "contain" }}
                    src={assetUrl(src)}
                    alt=""
                  />
                  <button
                    className="bare delete"
                    onClick={() => edit((e) => e.gallery.splice(i, 1))}
                  >
                    เอาออก
                  </button>
                </>
              )}
            />
            <div className="row">
              <Upload onFile={(url) => edit((e) => e.gallery.push(url))} />
              <ImagePicker pick={(url) => edit((e) => e.gallery.push(url))} />
            </div>
          </div>
          <div className="box form side">
            <label className="option">
              ปักหมุด
              <input
                type="checkbox"
                checked={item.featured}
                onChange={() => edit((e) => (e.featured = !e.featured))}
              />
            </label>
            {item.kind === "experience" && (
              <CompanyLogoField
                item={item}
                onChange={(url) => edit((e) => (e.companyLogo = url))}
              />
            )}
            {item.cover && <img src={assetUrl(item.cover)} alt="รูปปก" />}
            <Field
              name="รูปปก · URL"
              value={item.cover}
              set={(url) => edit((e) => (e.cover = url))}
            />
            <div className="row">
              <Upload
                folder={item.kind}
                onFile={(url) => edit((e) => (e.cover = url))}
              />
              <ImagePicker pick={(url) => edit((e) => (e.cover = url))} />
            </div>
            <label>
              หมวดหมู่
              <select
                value={item.category}
                onChange={(ev) => {
                  const v = ev.target.value;
                  edit((e) => (e.category = v));
                }}
              >
                <option value="">ไม่ระบุ</option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <TagField
              value={item.tags}
              set={(v) => {
                if (v !== item.tags) edit((e) => (e.tags = v));
              }}
              suggestions={entries.map((e) => e.tags)}
            />
            <h3>Tech Stack</h3>
            {site.profile.skills.map((g) => (
              <div key={g.name}>
                <small>{g.name}</small>
                <div className="row suggestions">{g.items.map(techButton)}</div>
              </div>
            ))}
            {extras.length > 0 && (
              <div className="row">{extras.map(techButton)}</div>
            )}
            {(["github", "demo"] as const).map((k) => (
              <Field
                key={k}
                name={k === "github" ? "GitHub URL" : "Demo URL"}
                value={item[k]}
                set={(v) => edit((e) => (e[k] = v))}
              />
            ))}
            <details>
              <summary>เนื้อหาที่เกี่ยวข้อง ({item.related.length})</summary>
              {entries
                .filter((x) => x.id !== item.id && !x.trashed)
                .map((x) => (
                  <label key={x.id} className="option">
                    {tr(x.title) || nameOf(x)}
                    <input
                      type="checkbox"
                      checked={item.related.includes(x.id)}
                      onChange={() =>
                        edit(
                          (e) =>
                            (e.related = e.related.includes(x.id)
                              ? e.related.filter((i) => i !== x.id)
                              : [...e.related, x.id]),
                        )
                      }
                    />
                  </label>
                ))}
            </details>
          </div>
        </div>
      )}
    </>
  );
}

function CompanyLogoField({
  item,
  onChange,
}: {
  item: Entry;
  onChange: (url: string) => void;
}) {
  return (
    <section className="company-logo-field">
      <b>โลโก้บริษัท</b>
      <small>แสดงหน้าช่วงเวลาทำงานบนไทม์ไลน์</small>
      {item.cover && !item.companyLogo && (
        <button type="button" onClick={() => onChange(item.cover)}>
          ใช้รูปปกเป็นโลโก้บริษัท
        </button>
      )}
      {item.companyLogo && (
        <div className="row">
          <CompanyLogo item={item} resolve={assetUrl} size={64} />
          <button className="bare delete" onClick={() => onChange("")}>
            เอาโลโก้ออก
          </button>
        </div>
      )}
      <div className="row">
        <Upload folder="experience" onFile={onChange} />
        <ImagePicker pick={onChange} />
      </div>
    </section>
  );
}
