import { useEffect, useState, useRef } from "react";
import { api, message, upload } from "./client";
import { Images, Copy, Trash2, UploadCloud, X } from "lucide-react";
import type { Site } from "../../../shared/model";
type PickImage = (url: string) => void;
export function ImagePicker({ pick }: { pick: PickImage }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, toggle] = useState(false);
  return (
    <>
      <button
        onClick={() => {
          toggle(true);
          dialog.current?.showModal();
        }}
      >
        <Images /> คลังไฟล์
      </button>
      <dialog ref={dialog} onClose={() => toggle(false)}>
        <button
          className="close"
          aria-label="ปิด"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        {open && (
          <Media
            pick={(url) => {
              dialog.current?.close();
              pick(url);
            }}
          />
        )}
      </dialog>
    </>
  );
}
export function Media({ site, pick }: { site?: Site; pick?: PickImage }) {
  const [offset, page] = useState(0),
    [version, refresh] = useState(0),
    [search, query] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, tell] = useState("");
  const [data, set] = useState<{
    files: {
      url: string;
      name: string;
      label: string;
      size: number;
      temporary: boolean;
    }[];
    more: boolean;
  }>({ files: [], more: false });
  useEffect(() => {
    let active = true;
    api
      .get("/media", { params: { offset, search } })
      .then((r) => {
        if (active) set(r.data);
      })
      .catch((e) => {
        if (active) tell(message(e));
      });
    return () => {
      active = false;
    };
  }, [offset, search, version]);
  function reload() {
    page(0);
    refresh((x) => x + 1);
  }
  async function send(files: File[]) {
    if (busy || !files.length) return;
    setBusy(true);
    const errors = [];
    for (const [i, file] of files.entries()) {
      tell("กำลังอัปโหลด " + (i + 1) + " / " + files.length);
      try {
        await upload(file);
      } catch (e) {
        errors.push(file.name + " " + message(e));
      }
    }
    query("");
    reload();
    tell(errors.join(", ") || "อัปโหลดแล้ว " + files.length + " ไฟล์");
    setBusy(false);
  }
  const files = data.files.filter((x) => !pick || !x.name.endsWith(".pdf"));
  const content = JSON.stringify(site || {});
  return (
    <>
      <div className="page-actions">
        <h2>{pick ? "เลือกรูปภาพ" : "คลังไฟล์"}</h2>
        <input
          type="search"
          placeholder="ค้นหาชื่อไฟล์"
          value={search}
          onChange={(e) => {
            query(e.target.value);
            page(0);
          }}
        />
      </div>
      <label
        className="drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void send([...e.dataTransfer.files]);
        }}
      >
        <UploadCloud /> ลากไฟล์มาวาง หรือคลิกเพื่ออัปโหลด
        <small>
          PNG, JPG, WebP{!pick && ", PDF"} · สูงสุด 10 MB ต่อไฟล์หลังบีบอัด
        </small>
        <input
          type="file"
          hidden
          multiple
          disabled={busy}
          accept={
            "image/png,image/jpeg,image/webp" + (pick ? "" : ",application/pdf")
          }
          onChange={(e) => {
            void send(Array.from(e.target.files || []));
            e.target.value = "";
          }}
        />
      </label>
      {notice && <p role="status">{notice}</p>}
      <div className="grid media">
        {files.map(({ name, url, size, label, temporary }) => {
          const used =
            content.includes(url) || content.includes("/" + name + "?token=");
          const thumb = name.endsWith(".pdf") ? (
            <strong>PDF</strong>
          ) : (
            <img src={url} alt={label} />
          );
          return (
            <div className="box" key={name}>
              {pick ? (
                <button className="tile" onClick={() => pick(url)}>
                  {thumb}
                </button>
              ) : (
                <a className="tile" href={url} rel="noreferrer" target="_blank">
                  {thumb}
                </a>
              )}
              <b>{label}</b>
              <small>
                {Math.ceil(size / 1024)} KB {used && "· ใช้งานอยู่"}
              </small>
              {!pick && (
                <div className="row">
                  <button
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(url);
                        tell(
                          temporary
                            ? "คัดลอกลิงก์ชั่วคราวแล้ว · ใช้ได้ไม่เกิน 1 ชั่วโมง"
                            : "คัดลอกลิงก์แล้ว",
                        );
                      } catch {
                        prompt("URL", url);
                      }
                    }}
                  >
                    <Copy /> {temporary ? "คัดลอกลิงก์ชั่วคราว" : "คัดลอก URL"}
                  </button>
                  <button
                    className="delete"
                    title="ลบไฟล์"
                    disabled={used || busy}
                    onClick={async () => {
                      if (!confirm("ลบไฟล์ " + label + " ถาวร?")) return;
                      try {
                        await api.delete("/media", { params: { path: name } });
                        reload();
                        tell("ลบไฟล์แล้ว");
                      } catch (e) {
                        tell(message(e));
                      }
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {!files.length && <p className="empty">ไม่พบไฟล์</p>}
      {(offset > 0 || data.more) && (
        <div className="row">
          <button disabled={!offset} onClick={() => page(offset - 50)}>
            ก่อนหน้า
          </button>
          <button disabled={!data.more} onClick={() => page(offset + 50)}>
            ถัดไป
          </button>
        </div>
      )}
    </>
  );
}
