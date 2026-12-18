import { auth, demo } from "../client";
import { labels } from "../../../../shared/model";
export const groups = ["experience", "projects", "activities"] as const;
export const tabs = {
  profile: "โปรไฟล์",
  about: "เกี่ยวกับฉัน",
  contact: "ติดต่อ",
  layout: "จัดหน้าเว็บ",
  ...Object.fromEntries(groups.map((k) => [k, labels[k][0]])),
  categories: "หมวดหมู่",
  media: "คลังไฟล์",
} as Record<string, string>;

export function Sidebar({
  tab,
  go,
}: {
  tab: string;
  go: (tab: string) => void;
}) {
  return (
    <aside>
      <h2>
        Portfolio<span>.cms</span>
      </h2>
      {Object.keys(tabs).map((k) => (
        <button
          key={k}
          className={tab === k ? "active" : ""}
          onClick={() => {
            go(k);
          }}
        >
          {tabs[k]}
        </button>
      ))}
      <a
        href={process.env.NEXT_PUBLIC_WEB_URL || "http://localhost:3000"}
        target="_blank"
        rel="noreferrer"
      >
        เปิดเว็บไซต์ ↗
      </a>
      {demo ? (
        <small>Local demo</small>
      ) : (
        <button onClick={() => auth?.auth.signOut()}>ออกจากระบบ</button>
      )}
    </aside>
  );
}
export function Login({
  notice,
  tell,
}: {
  notice: string;
  tell: (v: string) => void;
}) {
  return (
    <div className="login">
      <h1>Portfolio CMS</h1>
      <p>
        {notice ||
          (demo
            ? "กำลังโหลด…"
            : auth
              ? "สำหรับเจ้าของเว็บไซต์"
              : "ตั้งค่า Supabase เพื่อเปิด Google Login")}
      </p>
      {auth && (
        <button
          className="save"
          onClick={async () => {
            const { error } = await auth!.auth.signInWithOAuth({
              provider: "google",
              options: {
                redirectTo: location.origin,
                queryParams: { prompt: "select_account" },
              },
            });
            if (error) tell(error.message);
          }}
        >
          เข้าสู่ระบบด้วย Google
        </button>
      )}
    </div>
  );
}
