import { useState, useEffect } from "react";
import { api, message } from "./client";
import { Upload } from "./editor";
export function Media({ dirty }: { dirty: boolean }) {
  const [offset, page] = useState(0),
    [version, reload] = useState(0);
  const [data, set] = useState<{
    files: { name: string; url: string }[];
    more: boolean;
  }>({ files: [], more: false });
  const [notice, tell] = useState("");
  useEffect(() => {
    let active = true;
    api
      .get("/media", { params: { offset } })
      .then((r) => {
        if (active) set(r.data);
      })
      .catch((e) => tell(message(e)));
    return () => {
      active = false;
    };
  }, [offset, version]);
  function refresh() {
    page(0);
    reload((v) => v + 1);
  }
  return (
    <>
      <div className="row">
        <Upload onFile={refresh} />
        <Upload pdf onFile={refresh} />
        {notice}
      </div>
      {data.files.map(({ name, url }) => (
        <div className="card" key={name}>
          <a href={url} target="_blank" rel="noreferrer">
            {name.endsWith("pdf") ? (
              "PDF"
            ) : (
              <img width={96} src={url} alt={name} />
            )}
          </a>
          <input readOnly value={url} onFocus={(e) => e.target.select()} />
          <button
            onClick={async () => {
              await navigator.clipboard.writeText(url);
              tell("คัดลอกลิงก์แล้ว");
            }}
          >
            คัดลอก URL
          </button>
          <button
            disabled={dirty}
            onClick={async () => {
              if (confirm("ลบไฟล์ออกจากพื้นที่จัดเก็บถาวร?"))
                try {
                  await api.delete("/media/" + name);
                  tell("ลบแล้ว");
                  refresh();
                } catch (e) {
                  tell(message(e));
                }
            }}
          >
            ลบไฟล์
          </button>
        </div>
      ))}
      <div className="row">
        <button disabled={!offset} onClick={() => page(offset - 50)}>
          ก่อนหน้า
        </button>
        <button disabled={!data.more} onClick={() => page(offset + 50)}>
          ถัดไป
        </button>
      </div>
    </>
  );
}
