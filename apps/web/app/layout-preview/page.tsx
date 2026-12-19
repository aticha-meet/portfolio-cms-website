"use client";
import { useEffect, useState } from "react";
import Portfolio from "../portfolio";
import { schema, type Site } from "../../../../shared/model";
export default function Preview() {
  const [site, set] = useState<Site>();
  useEffect(() => {
    const origin = new URL(
      process.env.NEXT_PUBLIC_ADMIN_URL || "http://localhost:3001",
    ).origin;
    function receive(e: MessageEvent) {
      if (
        e.origin !== origin ||
        e.source !== parent ||
        e.data?.type !== "portfolio-layout"
      )
        return;
      const result = schema.safeParse(e.data.site);
      if (result.success) set(result.data);
    }
    window.addEventListener("message", receive);
    if (parent !== window) parent.postMessage("portfolio-ready", origin);
    return () => window.removeEventListener("message", receive);
  }, []);
  return site ? (
    <div
      onClickCapture={(e) => {
        if ((e.target as HTMLElement).closest("a")) e.preventDefault();
      }}
    >
      <Portfolio site={site} lang="th" />
    </div>
  ) : (
    <p>รอข้อมูลจาก CMS…</p>
  );
}
