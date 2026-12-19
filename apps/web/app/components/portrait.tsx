import { MonkeyCompanion } from "./mascot/monkey-companion";
export function Portrait({
  src,
  en,
  animation,
}: {
  src: string;
  en: boolean;
  animation: boolean;
}) {
  return (
    <div className="portrait">
      <div className="frame">
        <div className="bar">
          <i />
          <i />
          <i />
        </div>
        <img alt={en ? "Profile" : "รูปโปรไฟล์"} src={src || "/profile.webp"} />
      </div>
      <span className="spark" />
      <span className="spark right" />
      {animation && <MonkeyCompanion en={en} />}
    </div>
  );
}
