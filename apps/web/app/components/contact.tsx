import { ArrowUpRight, AtSign, Globe, Send } from "lucide-react";
import { locale, type Profile } from "./locale";
import type { Lang } from "../../../../shared/model";
import { Git } from "./git";
import { CopyEmail } from "./copy-email";
import "./contact.css";

function SocialLink({
  url,
  github = false,
}: {
  url: string;
  github?: boolean;
}) {
  const { hostname, pathname } = new URL(url);
  const host = hostname.replace(/^www\./, "");
  const label = github ? "GitHub" : host === "linkedin.com" ? "LinkedIn" : host;
  const handle = pathname.split("/").filter(Boolean).pop();
  return (
    <a
      className="contact-line"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      <span className="contact-icon">
        {github ? <Git /> : <Globe size={22} />}
      </span>
      <span>
        <span className="channel">{label}</span>
        <strong>{handle ? "@" + handle : host}</strong>
      </span>
      <ArrowUpRight aria-hidden />
    </a>
  );
}
export function Contact({ profile, lang }: { profile: Profile; lang: Lang }) {
  const { t, tr } = locale(lang);
  const { email, github, social, contactMessage } = profile;
  return (
    <div className="postcard" data-perch="contact">
      <div className="invitation">
        <h3>
          {t("มาคุยกันครับ", "Let’s talk")}
          <span>.</span>
        </h3>
        {tr(contactMessage) && <p>{tr(contactMessage)}</p>}
        {email && (
          <a className="btn primary" href={"mailto:" + email}>
            <Send size={20} />
            {t("เขียนอีเมล", "Write an email")}
          </a>
        )}
      </div>
      <div className="channels">
        {email && (
          <div className="contact-line">
            <span className="contact-icon">
              <AtSign size={23} />
            </span>
            <span>
              <span className="channel">{t("อีเมล", "Email")}</span>
              <strong className="address">{email}</strong>
            </span>
            <CopyEmail email={email} lang={lang} />
          </div>
        )}
        {github && <SocialLink url={github} github />}
        {social && <SocialLink url={social} />}
      </div>
      <span className="stamp" aria-hidden>
        <img src="/logo.png" alt="" />
      </span>
    </div>
  );
}
