import { bi, type Site, type Milestone } from "../../../../shared/model";
import { AboutFields } from "./about-fields";
import {
  Field,
  Order,
  Languages,
  type LanguageProps,
  type Update,
} from "./controls";
export function TimelineForm({
  profile,
  update,
  lang,
  setLang,
}: { profile: Site["profile"]; update: Update } & LanguageProps) {
  const rows = profile.timeline;
  function add(kind: Milestone["kind"]) {
    const id = crypto.randomUUID();
    update((s) =>
      s.profile.timeline.push({
        id,
        kind,
        period: bi(),
        org: bi(),
        title: bi(),
        description: bi(),
      }),
    );
  }
  return (
    <>
      <Languages lang={lang} setLang={setLang} />
      <Field
        long
        name={"เกี่ยวกับฉัน · " + lang}
        value={profile.about[lang]}
        set={(v) => update((s) => (s.profile.about[lang] = v))}
      />
      <Field
        long
        name={"การศึกษา · " + lang}
        value={profile.education[lang]}
        set={(v) => update((s) => (s.profile.education[lang] = v))}
      />
      <AboutFields profile={profile} update={update} />
      <h3>ไทม์ไลน์การทำงานและการศึกษา</h3>
      <div className="row">
        <button onClick={() => add("work")}>＋ การทำงาน</button>
        <button onClick={() => add("university")}>＋ มหาวิทยาลัย</button>
      </div>
      {rows.map((x, i) => (
        <div className="milestone" key={x.id}>
          <div className="row">
            <b>{x.kind === "work" ? "การทำงาน" : "มหาวิทยาลัย"}</b>
            <Order
              list={rows}
              x={x}
              change={(a) => update((s) => (s.profile.timeline = a))}
            />
            <button
              onClick={() => {
                if (confirm("ลบรายการนี้?"))
                  update((s) => s.profile.timeline.splice(i, 1));
              }}
            >
              ลบรายการ
            </button>
          </div>
          {(["period", "title", "org", "description"] as const).map(
            (field, j) => (
              <Field
                key={field}
                name={
                  [
                    "ช่วงเวลา",
                    x.kind === "work" ? "ตำแหน่ง" : "สาขา / หลักสูตร",
                    x.kind === "work" ? "องค์กร" : "มหาวิทยาลัย",
                    "รายละเอียด",
                  ][j] +
                  " · " +
                  lang
                }
                value={x[field][lang]}
                long={field === "description"}
                set={(v) =>
                  update((s) => (s.profile.timeline[i][field][lang] = v))
                }
              />
            ),
          )}
        </div>
      ))}
    </>
  );
}
