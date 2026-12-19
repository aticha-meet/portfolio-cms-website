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
