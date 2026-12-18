import type { Site, Lang } from "../../../../shared/model";
export type Update = (fn: (site: Site) => void) => void;
export type LanguageProps = { lang: Lang; setLang: (lang: Lang) => void };
export function Field({
  name,
  value,
  set,
  long,
}: {
  name: string;
  value: string;
  set: (v: string) => void;
  long?: boolean;
}) {
  const props = {
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      set(e.target.value),
  };
  return (
    <label>
      {name}
      {long ? <textarea rows={3} {...props} /> : <input {...props} />}
    </label>
  );
}
export function Order<T>({
  list,
  x,
  change,
}: {
  list: T[];
  x: T;
  change: (list: T[]) => void;
}) {
  const i = list.indexOf(x);
  function move(j: number) {
    const a = [...list];
    a.splice(i, 1);
    a.splice(j, 0, x);
    change(a);
  }
  return (
    <div className="row">
      <button title="เลื่อนขึ้น" disabled={!i} onClick={() => move(i - 1)}>
        ↑
      </button>
      <button
        title="เลื่อนลง"
        disabled={i === list.length - 1}
        onClick={() => move(i + 1)}
      >
        ↓
      </button>
    </div>
  );
}

export function Languages({ lang, setLang }: LanguageProps) {
  return (
    <div className="row">
      {(["th", "en"] as const).map((l) => (
        <button
          key={l}
          className={lang === l ? "active" : ""}
          onClick={() => setLang(l)}
        >
          {l === "th" ? "ภาษาไทย" : "English"}
        </button>
      ))}
    </div>
  );
}
