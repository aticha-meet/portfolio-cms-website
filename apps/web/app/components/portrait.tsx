"use client";
import { useEffect, useState } from "react";
export function Portrait({ src, en }: { src: string; en: boolean }) {
  const [step, set] = useState(0);
  const [moving, move] = useState(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      if (!document.hidden) set((n) => (n + 1) % 4);
    }, 8500);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!step) return;
    move(true);
    const t = setTimeout(() => move(false), 1050);
    return () => {
      clearTimeout(t);
      move(false);
    };
  }, [step]);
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
      <button
        className={"ape pos" + step + (moving ? " moving" : "")}
        onClick={() => set((n) => (n + 1) % 4)}
        aria-label={en ? "Move orangutan" : "ให้น้องลิงปีน"}
      >
        <img src="/hang.png" alt="" />
        <img src="/climb.png" alt="" />
      </button>
    </div>
  );
}
