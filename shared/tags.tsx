import "./tags.css";
import { parseTags } from "./parse-tags";
export { parseTags };
export function Tags({
  value,
  remove,
}: {
  value: string;
  remove?: (tag: string) => void;
}) {
  const tags = parseTags(value);
  if (!tags.length) return null;
  return (
    <ul className="tag-list">
      {tags.map((tag) => (
        <li key={tag}>
          {tag}
          {remove && (
            <button
              type="button"
              aria-label={"ลบแท็ก " + tag}
              onClick={() => remove(tag)}
            >
              ×
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
