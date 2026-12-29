/** One key for a commander or a pair, however the names are spaced, capitalised or ordered. */
export const commanderKey = (label: unknown) =>
  String(label || "")
    .split("/")
    .map((name) => name.toLowerCase().replace(/[^a-z0-9]/g, ""))
    .filter(Boolean)
    .sort()
    .join("|");
