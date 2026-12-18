import { Tags, parseTags } from "../../../../shared/tags";
export function TagField({
  value,
  set,
  suggestions,
}: {
  value: string;
  set: (v: string) => void;
  suggestions: string[];
}) {
  const tags = parseTags(value);
  const options = parseTags(["Robot", "IoT", ...suggestions].join(","))
    .filter((x) => !tags.some((t) => t.toLowerCase() === x.toLowerCase()))
    .slice(0, 10);
  return (
    <div>
      <label>
        แท็ก · คั่นด้วยจุลภาค
        <input
          value={value}
          placeholder="Robot, IoT"
          onChange={(e) => set(e.target.value)}
          onBlur={() => set(tags.join(", "))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              set(tags.join(", ") + (tags.length ? ", " : ""));
            }
          }}
        />
      </label>
      <Tags
        value={value}
        remove={(tag) => set(tags.filter((t) => t !== tag).join(", "))}
      />
      <div className="row suggestions">
        {options.map((x) => (
          <button key={x} onClick={() => set([...tags, x].join(", "))}>
            ＋ {x}
          </button>
        ))}
      </div>
    </div>
  );
}
