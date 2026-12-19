import { ImagePicker } from "../media";
import { assetUrl } from "../client";
import { useState } from "react";
import { type Site } from "../../../../shared/model";
import { Languages, Field, type LanguageProps, type Update } from "./controls";
import { Upload } from "../editor";
type Props = { site: Site; update: Update };
export function ProfileForm({
  site: { profile: p },
  update,
  lang,
  setLang,
}: Props & LanguageProps) {
  return (
    <>
      <Languages lang={lang} setLang={setLang} />
      {(["name", "photo"] as const).map((k, i) => (
        <div key={k}>
          <Field
            name={["ชื่อ", "รูปโปรไฟล์"][i]}
            value={p[k]}
            set={(v) => update((s) => (s.profile[k] = v))}
          />
          {k === "photo" && (
            <div className="row photo-picker">
              <img
                width={90}
                height={90}
                src={assetUrl(p.photo || "/profile.webp")}
                alt="รูปโปรไฟล์"
              />
              <Upload
                folder="profile"
                onFile={(url) => update((s) => (s.profile.photo = url))}
              />
              <ImagePicker
                pick={(url) => update((s) => (s.profile.photo = url))}
              />
            </div>
          )}
        </div>
      ))}
      {(["role", "bio", "resume"] as const).map((k, i) => (
        <Field
          key={k}
          long={k === "bio"}
          name={["สายงาน", "แนะนำตัว", "Resume URL"][i] + " · " + lang}
          value={p[k][lang]}
          set={(v) => update((s) => (s.profile[k][lang] = v))}
        />
      ))}
      <Upload
        pdf
        onFile={(url) => update((s) => (s.profile.resume[lang] = url))}
      />
    </>
  );
}
export function ContactForm({
  site: { profile },
  update,
  lang,
  setLang,
}: Props & LanguageProps) {
  return (
    <>
      <Languages lang={lang} setLang={setLang} />
      <Field
        long
        name={"ข้อความชวนติดต่อ · " + lang}
        value={profile.contactMessage[lang]}
        set={(v) => update((s) => (s.profile.contactMessage[lang] = v))}
      />
      <Field
        name="อีเมล"
        value={profile.email}
        set={(v) => update((s) => (s.profile.email = v.trim()))}
      />
      {profile.email.endsWith("@example.com") && (
        <small>อีเมลตัวอย่างสำหรับทดลองแสดงผล กรุณาเปลี่ยนก่อนเผยแพร่</small>
      )}
      <Field
        name="GitHub URL"
        value={profile.github}
        set={(v) => update((s) => (s.profile.github = v.trim()))}
      />
      <small>ใช้กับปุ่ม GitHub บนหน้าแรกด้วย</small>
      <Field
        name="ลิงก์โซเชียลเพิ่มเติม เช่น LinkedIn"
        value={profile.social}
        set={(v) => update((s) => (s.profile.social = v.trim()))}
      />
    </>
  );
}
export function CategoriesForm({
  site: { categories, entries },
  update,
}: Props) {
  const [category, input] = useState("");
  return (
    <>
      <div className="row">
        <input
          placeholder="ชื่อหมวดหมู่"
          value={category}
          onChange={(e) => input(e.target.value)}
        />
        <button
          onClick={() => {
            if (category.trim() && !categories.includes(category.trim()))
              update((s) => s.categories.push(category.trim()));
            input("");
          }}
        >
          เพิ่ม
        </button>
      </div>
      {categories.map((c) => (
        <div className="card" key={c}>
          <b>{c}</b>
          <button
            onClick={() => {
              const n = prompt("ชื่อหมวดหมู่", c)?.trim();
              if (n && !categories.includes(n))
                update((s) => {
                  s.categories[s.categories.indexOf(c)] = n;
                  s.entries.forEach((x) => {
                    if (x.category === c) x.category = n;
                  });
                });
            }}
          >
            แก้ไข
          </button>
          <button
            disabled={entries.some((x) => x.category === c)}
            onClick={() =>
              update(
                (s) => (s.categories = s.categories.filter((x) => x !== c)),
              )
            }
          >
            ลบ
          </button>
        </div>
      ))}
    </>
  );
}
