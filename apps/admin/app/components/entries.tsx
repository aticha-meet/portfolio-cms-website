import { useState } from "react";
import {
  blank,
  pick,
  type Entry,
  type Site,
  type Lang,
} from "../../../../shared/model";
import {
  Languages,
  Order,
  Field,
  type LanguageProps,
  type Update,
} from "./controls";
import { Editor, Upload } from "../editor";
import { Tags } from "../../../../shared/tags";
import { TagField } from "./tags";
type Props = { site: Site; update: Update; select: (id: string) => void };
export function EntryList({
  site: { entries },
  tab,
  update,
  select,
  lang,
}: Props & { tab: Entry["kind"]; lang: Lang }) {
  const rows = entries.filter((e) => e.kind === tab);
  return (
    <>
      <button
        className="active"
        onClick={() => {
          const e = blank(tab as Entry["kind"], crypto.randomUUID());
          update((s) => s.entries.push(e));
          select(e.id);
        }}
      >
        ＋ เพิ่มรายการ
      </button>
      {rows.map((x) => (
        <div className="card" key={x.id}>
          <button className="name" onClick={() => select(x.id)}>
            {pick(x.title, lang) || "ไม่มีชื่อ"}
          </button>
          <small>{x.published ? "Published" : "Draft"}</small>
          <Order
            list={rows}
            x={x}
            change={(a) =>
              update(
                (s) =>
                  (s.entries = [
                    ...s.entries.filter((e) => e.kind !== tab),
                    ...a,
                  ]),
              )
            }
          />
        </div>
      ))}
    </>
  );
}
export function EntryForm({
  site: { entries, categories },
  current,
  lang,
  setLang,
  update,
  select,
}: Props & LanguageProps & { current: Entry }) {
  const id = current.id;
  const [preview, show] = useState(false);
  const tr = (v: Entry["title"]) => pick(v, lang);
  function edit(fn: (e: Entry) => void) {
    update((s) => fn(s.entries.find((e) => e.id === id)!));
  }

  return (
    <>
      <div className="row">
        <button
          onClick={() => {
            select("");
            show(false);
          }}
        >
          ← รายการ
        </button>
        <Languages lang={lang} setLang={setLang} />
        <button onClick={() => show(!preview)}>
          {preview ? "แก้ไข" : "ดูตัวอย่าง"}
        </button>
      </div>
      {preview ? (
        <article>
          <h1>{tr(current.title)}</h1>
          <Tags value={current.tags} />
          {current.cover && (
            <img
              src={
                current.cover.startsWith("/")
                  ? (process.env.NEXT_PUBLIC_WEB_URL ||
                      "http://localhost:3000") + current.cover
                  : current.cover
              }
              alt=""
            />
          )}
          <p>{tr(current.description)}</p>
          <Editor
            key={"preview" + id + lang}
            value={tr(current.body)}
            onChange={() => {}}
            readOnly
          />
        </article>
      ) : (
        <>
          <div className="row">
            {(["published", "featured"] as const).map((k) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={current[k]}
                  onChange={() => edit((e) => (e[k] = !current[k]))}
                />
                {k === "published" ? "เผยแพร่" : "ปักหมุด"}
              </label>
            ))}
          </div>
          {(["title", "org", "period", "description"] as const).map((k, i) => (
            <Field
              key={k}
              name={
                ["ชื่อเรื่อง", "องค์กร / สถานที่", "ช่วงเวลา", "คำอธิบาย"][i] +
                " · " +
                lang
              }
              value={current[k][lang]}
              long={k === "description"}
              set={(v) => edit((e) => (e[k][lang] = v))}
            />
          ))}
          รายละเอียด · {lang}
          <Editor
            key={id + lang}
            value={current.body[lang]}
            onChange={(v) => edit((e) => (e.body[lang] = v))}
          />
          <label>
            หมวดหมู่
            <select
              value={current.category}
              onChange={(ev) => {
                const v = ev.target.value;
                edit((e) => (e.category = v));
              }}
            >
              <option value="">—</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <TagField
            value={current.tags}
            set={(v) => edit((e) => (e.tags = v))}
            suggestions={entries.map((e) => e.tags)}
          />
          {(["github", "demo", "cover"] as const).map((k) => (
            <Field
              key={k}
              name={k}
              value={current[k]}
              set={(v) => edit((e) => (e[k] = v))}
            />
          ))}
          <Upload onFile={(v) => edit((e) => (e.cover = v))} />
          <h3>แกลเลอรี</h3>
          {current.gallery.map((src, i) => (
            <div key={i} className="card">
              <img src={src} width="100" alt="" />
              <button onClick={() => edit((e) => e.gallery.splice(i, 1))}>
                เอาออก
              </button>
            </div>
          ))}
          <Upload onFile={(v) => edit((e) => e.gallery.push(v))} />
          <h3>เนื้อหาที่เกี่ยวข้อง</h3>
          {entries
            .filter((x) => x.id !== id)
            .map((x) => (
              <label key={x.id}>
                <input
                  type="checkbox"
                  checked={current.related.includes(x.id)}
                  onChange={() =>
                    edit(
                      (e) =>
                        (e.related = e.related.includes(x.id)
                          ? e.related.filter((i) => i !== x.id)
                          : [...e.related, x.id]),
                    )
                  }
                />
                {tr(x.title)}
              </label>
            ))}
          <button
            className="delete"
            onClick={() => {
              if (confirm("ลบรายการนี้?")) {
                update((s) => {
                  s.entries = s.entries.filter((x) => x.id !== id);
                  s.entries.forEach(
                    (x) => (x.related = x.related.filter((i) => i !== id)),
                  );
                });
                select("");
              }
            }}
          >
            ลบรายการ
          </button>
        </>
      )}
    </>
  );
}
