const integer = new Intl.NumberFormat("en-US");

export const formatNumber = (value) => integer.format(value);

export const plural = (count, one, many = one + "s") => (count === 1 ? one : many);

/** Two-letter initials for avatars. Falls back to "?" for empty names. */
export function initials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/** Stable hue (0-359) derived from a string, so each person keeps the same avatar colour. */
export function hueFrom(text = "") {
  let hash = 0;
  for (const ch of text) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return hash % 360;
}
