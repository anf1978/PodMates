import { svg } from "../../ui/html.ts";

export const PROFILE_TYPE_COLORS: Readonly<Record<string, string>> = {
  Creature: "#7BAE7F",
  Land: "#B08D57",
  Artifact: "#9AA5B1",
  Enchantment: "#B48EAD",
  Instant: "#6FA8DC",
  Sorcery: "#C0625A",
  Planeswalker: "#D4AF37",
  Battle: "#E0977A",
  Kindred: "#5FBFBF",
  Unclassified: "#888888",
  Unknown: "#888888",
};

/** A ring of slices with small gaps between them, starting at the top. */
export function renderProfileRingSVG(slices: readonly { pct: number; color: string }[]) {
  const gap = slices.length > 1 ? 1.2 : 0;
  let from = 0;
  return svg`<svg viewBox="0 0 120 120" class="pp-ring" aria-hidden="true">
    ${slices.map((slice) => {
      const start = from;
      from += slice.pct;
      return svg`<circle cx="60" cy="60" r="46" fill="none" stroke=${slice.color} stroke-width="20"
        pathLength="100" stroke-dasharray=${`${Math.max(0.4, slice.pct - gap)} 100`}
        stroke-dashoffset=${-start} transform="rotate(-90 60 60)"/>`;
    })}
  </svg>`;
}
