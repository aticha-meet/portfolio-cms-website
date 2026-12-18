import { Fragment } from "react";
import type { Site } from "./model";
import "./tech-stack.css";
type Groups = Site["profile"]["skills"];
function property(name: string) {
  return /^[a-zA-Z_$][\w$]*$/.test(name) ? name : JSON.stringify(name);
}
export function TechStack({ groups }: { groups: Groups }) {
  if (!groups.length) return null;
  return (
    <div className="stack-window">
      <div className="stack-title" aria-hidden="true">
        <i />
        <i />
        <i />
        techStack.ts
      </div>
      <code aria-label="Tech Stack">
        <span className="stack-keyword">const</span> <b>techStack</b>
        {" = {\n"}
        {groups.map(({ name, items }, i) => (
          <span className="stack-line" key={i}>
            {"  "}
            <b>{property(name.trim())}</b>
            {": ["}
            {items
              .map((v) => v.trim())
              .filter(Boolean)
              .map((value, j) => (
                <Fragment key={j}>
                  {j > 0 ? ", " : null}
                  <span className="stack-string">{JSON.stringify(value)}</span>
                </Fragment>
              ))}
            {"]"}
            {i < groups.length - 1 ? "," : ""}
            {"\n"}
          </span>
        ))}
        {"};"}
      </code>
    </div>
  );
}
