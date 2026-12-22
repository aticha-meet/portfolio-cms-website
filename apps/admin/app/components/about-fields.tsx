import { ImagePicker } from "../media";
import { Upload } from "../editor";
import { Field, Order, type Update } from "./controls";
import type { Site } from "../../../../shared/model";
import { TechStack } from "../../../../shared/tech-stack";
export function AboutFields({
  profile,
  update,
}: {
  profile: Site["profile"];
  update: Update;
}) {
  const { aboutPhoto } = profile;
  const src = aboutPhoto || profile.photo || "/profile.webp";
  function setPhoto(url: string) {
    update((s) => (s.profile.aboutPhoto = url));
  }
  return (
    <>
      <h3>รูปด้านขวา</h3>
      <div className="row">
        <img
          width={104}
          height={104}
          style={{ objectFit: "contain", borderRadius: 10 }}
          src={
            src.startsWith("/")
              ? (process.env.NEXT_PUBLIC_WEB_URL || "http://localhost:3000") +
                src
              : src
          }
          alt="ตัวอย่างรูปเกี่ยวกับฉัน"
        />
        <Upload folder="profile" onFile={setPhoto} />
        <ImagePicker pick={setPhoto} />
        {aboutPhoto ? (
          <button onClick={() => setPhoto("")}>ใช้รูปโปรไฟล์แทน</button>
        ) : (
          <small>กำลังใช้รูปโปรไฟล์</small>
        )}
      </div>
      <Field name="URL รูปเกี่ยวกับฉัน" value={aboutPhoto} set={setPhoto} />
    </>
  );
}
export function Skills({
  profile: { skills },
  update,
}: {
  profile: Site["profile"];
  update: Update;
}) {
  return (
    <>
      <p>ตั้งชื่อหมวดแล้วคั่นแต่ละเทคโนโลยีด้วยจุลภาค เช่น React, Next.js</p>
      {skills.map((group, i) => (
        <div className="skill-editor" key={i}>
          <Field
            name="ชื่อหมวด"
            value={group.name}
            set={(v) => update((s) => (s.profile.skills[i].name = v))}
          />
          <Field
            name="เทคโนโลยี"
            value={group.items.join(",")}
            set={(v) =>
              update((s) => (s.profile.skills[i].items = v.split(/[,，]/)))
            }
          />
          <Order
            list={skills}
            x={group}
            change={(rows) => update((s) => (s.profile.skills = rows))}
          />
          <button onClick={() => update((s) => s.profile.skills.splice(i, 1))}>
            ลบหมวด
          </button>
        </div>
      ))}
      <button
        className="active"
        onClick={() =>
          update((s) => s.profile.skills.push({ name: "", items: [] }))
        }
      >
        ＋ เพิ่มหมวด
      </button>
      <TechStack groups={skills} />
    </>
  );
}
