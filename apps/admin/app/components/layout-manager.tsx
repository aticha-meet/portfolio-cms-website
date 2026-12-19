import { useState, useEffect, useRef } from "react";
import { Monitor, Smartphone } from "lucide-react";
import { type Site, labels } from "../../../../shared/model";
import { web } from "../client";
import { type Update, Languages, Field, type LanguageProps } from "./controls";
import { Sortable } from "./sortable";
import { groups } from "./navigation";
type Props = { site: Site; update: Update };
export function General({
  site: { preferences: p },
  update,
  lang,
  setLang,
}: Props & LanguageProps) {
  return (
    <>
      <Languages lang={lang} setLang={setLang} />
      <Field
        name="ชื่อเว็บไซต์ (SEO)"
        value={p.siteTitle}
        set={(v) => update((s) => (s.preferences.siteTitle = v))}
      />
      <Field
        long
        name={"คำอธิบายเว็บไซต์ · " + lang}
        value={p.description[lang]}
        set={(v) => update((s) => (s.preferences.description[lang] = v))}
      />
      <small>หากเว้นว่าง จะใช้ชื่อและคำแนะนำตัวจากโปรไฟล์</small>
    </>
  );
}
function Preview({ site }: { site: Site }) {
  const ready = useRef(false);
  const frame = useRef<HTMLIFrameElement>(null),
    box = useRef<HTMLDivElement>(null);
  const [mobile, toggle] = useState(false),
    [width, set] = useState(0);
  const size = mobile ? 390 : 1280;
  useEffect(() => {
    const container = box.current!;
    const listener = new ResizeObserver(() => set(container.clientWidth));
    listener.observe(container);
    return () => listener.disconnect();
  }, []);
  useEffect(() => {
    function send() {
      frame.current?.contentWindow?.postMessage(
        {
          type: "portfolio-layout",
          site: {
            ...site,
            entries: site.entries.filter((e) => e.published && !e.trashed),
          },
        },
        web,
      );
    }
    function receive(e: MessageEvent) {
      if (
        e.origin === web &&
        e.source === frame.current?.contentWindow &&
        e.data === "portfolio-ready"
      ) {
        ready.current = true;
        send();
      }
    }
    window.addEventListener("message", receive);
    if (ready.current) send();
    return () => window.removeEventListener("message", receive);
  }, [site]);
  const scale = Math.min(1, width / size);
  return (
    <div className="box preview">
      <div className="boxhead">
        ตัวอย่างหน้าแรก
        <button
          aria-pressed={!mobile}
          onClick={() => toggle(false)}
          title="เดสก์ท็อป"
        >
          <Monitor />
        </button>
        <button title="มือถือ" aria-pressed={mobile} onClick={() => toggle(true)}>
          <Smartphone />
        </button>
      </div>
      <div ref={box} className="viewport">
        <iframe
          ref={frame}
          title="ตัวอย่างหน้าเว็บ"
          src={web + "/layout-preview"}
          style={{
            width: size,
            height: Math.ceil(650 / (scale || 1)),
            transform: "scale(" + scale + ")",
            transformOrigin: "top left",
            marginLeft: Math.max(0, (width - size) / 2),
          }}
        />
      </div>
    </div>
  );
}
export function LayoutForm({ site, update }: Props) {
  const { hero, animation, limits } = site.preferences;
  return (
    <div className="layout-grid">
      <div className="box form">
        <label className="option">
          Hero
          <input
            type="checkbox"
            checked={hero}
            onChange={() => update((s) => (s.preferences.hero = !hero))}
          />
        </label>
        <label className="option">
          แอนิเมชันน้องลิง
          <input
            type="checkbox"
            checked={animation}
            disabled={!hero}
            onChange={() =>
              update((s) => (s.preferences.animation = !animation))
            }
          />
        </label>
        <h3>ลำดับบนหน้าแรก</h3>
        <Sortable
          items={site.sections}
          identify={(x) => x.key}
          change={(rows) => update((s) => (s.sections = rows))}
          render={({ key, visible }, i) => (
            <label className="option">
              {labels[key][0]}
              <input
                type="checkbox"
                checked={visible}
                onChange={() =>
                  update((s) => (s.sections[i].visible = !visible))
                }
              />
            </label>
          )}
        />
        <h3>จำนวนรายการที่แสดง</h3>
        {groups.map((k) => (
          <label className="option" key={k}>
            {labels[k][0]}
            <select
              value={limits[k]}
              onChange={(e) => {
                const n = Number(e.target.value);
                update((s) => (s.preferences.limits[k] = n));
              }}
            >
              {Array.from({ length: 24 }, (_, i) => (
                <option key={i}>{i + 1}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <Preview site={site} />
    </div>
  );
}
