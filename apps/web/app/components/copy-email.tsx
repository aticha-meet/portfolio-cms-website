"use client";
import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import type { Lang } from "../../../../shared/model";
import { locale } from "./locale";
export function CopyEmail({ email, lang }: { email: string; lang: Lang }) {
  const [state, set] = useState<"idle" | "copied" | "manual">("idle");
  const { t } = locale(lang);
  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => set("idle"), 2600);
    return () => clearTimeout(timer);
  }, [state]);
  const label = t("คัดลอกอีเมล", "Copy email");
  return (
    <button
      type="button"
      className="copy-address"
      aria-label={label}
      title={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(email);
          set("copied");
        } catch {
          set("manual");
        }
      }}
    >
      {state === "copied" ? <Check size={20} /> : <Copy size={20} />}
      <span role="status">
        {state === "copied"
          ? t("คัดลอกแล้ว", "Copied")
          : state === "manual"
            ? t(
                "เลือกและคัดลอกอีเมลด้วยตนเอง",
                "Select the email to copy it manually",
              )
            : ""}
      </span>
    </button>
  );
}
