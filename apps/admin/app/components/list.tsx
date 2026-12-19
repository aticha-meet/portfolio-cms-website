import { useState } from "react";
import {
  LayoutGrid,
  List,
  Pin,
  CopyPlus,
  Trash2,
  RotateCcw,
  Plus,
  Eye,
  EyeOff,
} from "lucide-react";
import type { Entry, Site } from "../../../../shared/model";
import type { Change } from "../../../../shared/changes";
import { groups, tabs, type Go } from "./navigation";
import { Thumb, Locales, Status, nameOf, dateOf, NewEntry } from "./dashboard";
import { Sortable } from "./sortable";
export type Commit = (change: Change) => Promise<boolean>;
export function EntryList({
  tab,
  site,
  go,
  commit,
  busy,
}: {
  tab: string;
  site: Site;
  go: Go;
  commit: Commit;
  busy: boolean;
}) {
  const [query, search] = useState(""),
    [category, filter] = useState(""),
    [status, select] = useState(""),
    [grid, view] = useState(false),
    [page, setPage] = useState(0);
  const [reorder, full] = useState(false);
  const trash = tab === "trash";
  const kind = groups.find((k) => k === tab);
  const rows = site.entries.filter(
    (x) =>
      !!x.trashed === trash &&
      (!kind || kind === x.kind) &&
      (tab !== "drafts" || !x.published) &&
      (!status || x.published === (status === "live")) &&
      (!category || x.category === category) &&
      [
        x.title.th,
        x.title.en,
        x.org.th,
        x.org.en,
        x.tags,
        x.category,
        ...(x.technologies || []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const last = Math.max(0, Math.ceil(rows.length / 9) - 1),
    index = Math.min(page, last);
  const shown = reorder ? rows : rows.slice(index * 9, index * 9 + 9);
  const order = (sorted: Entry[]) => {
    let i = 0;
    const ids = site.entries.map((e) =>
      shown.includes(e) ? sorted[i++].id : e.id,
    );
    void commit({ action: "order", ids });
  };
  async function duplicate(x: Entry) {
    const item = {
      ...x,
      id: crypto.randomUUID(),
      featured: false,
      published: false,
      title: {
        th: x.title.th ? x.title.th.slice(0, 4980) + " (สำเนา)" : "",
        en: x.title.en ? x.title.en.slice(0, 4980) + " (copy)" : "",
      },
    };
    if (await commit({ action: "draft", item })) go(x.kind, item.id);
  }
  function row(e: Entry) {
    const action = (
      action: "publish" | "unpublish" | "feature" | "trash" | "restore",
    ) => commit({ action, item: e });
    return (
      <div className="entryrow">
        <button
          className="entryTitle bare"
          disabled={trash}
          onClick={() => go(e.kind, e.id)}
        >
          <Thumb item={e} />
          <span>
            {nameOf(e)}
            <small>
              {tabs[e.kind]}
              {e.category && " · " + e.category}
            </small>
          </span>
        </button>
        <Status item={e} />
        <Locales item={e} />
        <time>{dateOf(e)}</time>
        <div className="row tools">
          {trash ? (
            <>
              <button title="กู้คืนเป็นแบบร่าง" onClick={() => action("restore")}>
                <RotateCcw /> กู้คืน
              </button>
              <button
                className="bare delete"
                title="ลบถาวร"
                onClick={() => {
                  if (confirm("ลบถาวร? ไม่สามารถกู้คืนได้"))
                    void commit({ action: "purge", id: e.id });
                }}
              >
                <Trash2 />
              </button>
            </>
          ) : (
            <>
              <button
                title={e.featured ? "เลิกปักหมุด" : "ปักหมุด"}
                aria-pressed={e.featured}
                className="bare"
                onClick={() => action("feature")}
              >
                <Pin />
              </button>
              <button
                title={e.published ? "ถอนการเผยแพร่" : "เผยแพร่"}
                className="bare"
                onClick={() => {
                  if (
                    confirm(
                      e.published ? "ถอนรายการนี้จากเว็บไซต์?" : "เผยแพร่บนเว็บไซต์?",
                    )
                  )
                    void action(e.published ? "unpublish" : "publish");
                }}
              >
                {e.published ? <EyeOff /> : <Eye />}
              </button>
              <button
                title="ทำสำเนา"
                className="bare"
                onClick={() => duplicate(e)}
              >
                <CopyPlus />
              </button>
              <button
                className="bare delete"
                title="ย้ายไปถังขยะ"
                onClick={() => {
                  if (confirm("ย้ายรายการนี้ไปถังขยะ?")) void action("trash");
                }}
              >
                <Trash2 />
              </button>
            </>
          )}
        </div>
      </div>
    );
  }
  return (
    <>
      <div className="page-actions">
        <h2>
          {tabs[tab]} · {rows.length}
        </h2>
        {kind ? (
          <button className="primary" onClick={() => go(kind, "new")}>
            <Plus /> เพิ่มรายการ
          </button>
        ) : (
          !trash && <NewEntry go={go} />
        )}
      </div>
      <fieldset className="box collection" disabled={busy}>
        <div className="filters row">
          <input
            type="search"
            placeholder="ค้นหาชื่อ แท็ก หรือเทคโนโลยี"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              setPage(0);
            }}
          />
          <select
            aria-label="กรองหมวดหมู่"
            value={category}
            onChange={(e) => {
              filter(e.target.value);
              setPage(0);
            }}
          >
            <option value="">ทุกหมวดหมู่</option>
            {site.categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          {!trash && tab !== "drafts" && (
            <select
              aria-label="กรองสถานะ"
              value={status}
              onChange={(e) => {
                select(e.target.value);
                setPage(0);
              }}
            >
              <option value="">ทุกสถานะ</option>
              <option value="live">เผยแพร่</option>
              <option value="draft">แบบร่าง</option>
            </select>
          )}
          {(last > 0 || reorder) && (
            <button aria-pressed={reorder} onClick={() => full(!reorder)}>
              {reorder ? "แบ่งหน้า" : "เรียงทั้งหมด"}
            </button>
          )}
          <button title={grid ? "ตาราง" : "การ์ด"} onClick={() => view(!grid)}>
            {grid ? <List /> : <LayoutGrid />}
          </button>
        </div>
        {!grid && (
          <div className="entryrow caption">
            <span>ชื่อรายการ</span>
            <span>สถานะ</span>
            <span>ภาษา</span>
            <span>แก้ไขล่าสุด</span>
            <span>จัดการ</span>
          </div>
        )}
        <Sortable
          className={grid ? "grid" : "table"}
          items={shown}
          identify={(e) => e.id}
          change={order}
          render={row}
        />
        {!shown.length && <p className="empty">ไม่พบรายการ</p>}
        {!reorder && last > 0 && (
          <div className="row paging">
            <button disabled={!index} onClick={() => setPage(index - 1)}>
              ก่อนหน้า
            </button>
            {index + 1} / {last + 1}
            <button
              disabled={index === last}
              onClick={() => setPage(index + 1)}
            >
              ถัดไป
            </button>
          </div>
        )}
      </fieldset>
    </>
  );
}
