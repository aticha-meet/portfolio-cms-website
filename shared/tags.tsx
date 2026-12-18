import "./tags.css";
export function parseTags(raw: string) {
  const seen = new Set<string>();
  return raw
    .split(/[,，\n]/)
    .map((s) => s.trim().replace(/^#+/, "").trim())
    .filter((s) => {
      const key = s.toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}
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
