import { ordinal } from "./format.ts";

// The five-axis radar ("radial") chart drawn under Deck Chart. Pure: it returns the
// SVG markup as a string, so the caller decides where it goes. The classes it adds (the tier,
// the turning outer ring, the strongest axis's crystal, per-axis indexes) are styled and
// animated by src/features/deck-chart/results/chart-vfx.css.

export interface RadarAxis {
  key: string;
  /** Trusted app text (axis names), inserted without escaping. */
  label: string;
  /** A shorter name for narrow screens, so the chart itself can be drawn bigger. */
  short?: string;
}

/** The chart's look, from the deck's Spark percentile: verdant, gilded or the storm. */
export type RadarTier = "verdant" | "gilded" | "storm";

export interface RadarChartInput {
  axes: readonly RadarAxis[];
  /** Score per axis key, 0–10. */
  scores: Readonly<Record<string, number>>;
  /** Reference-set percentile for an axis score, or null when there is none. */
  percentile: (axisKey: string, score: number) => number | null;
  /** Width in CSS pixels the chart will be shown at. */
  boxWidth: number;
  /** Current text-size multiplier (1 = default). */
  textZoom?: number;
  tier?: RadarTier;
}

const WIDTH = 680;
const HEIGHT = 560;
const LEVELS = 5;
const LABEL_FRAC = 1.2;
/** Narrow screens: the shape grows as far as the side labels allow, between these radii. */
const NARROW_MIN_RADIUS = 118;
const NARROW_MAX_RADIUS = 165;

/**
 * Builds the radar SVG. The viewBox has generous margins, so every label keeps
 * 55px+ of clearance at any width; the SVG scales as a whole. Below 480px the
 * text is sized from the real box width instead, so it stays readable on phones,
 * the labels use their short names, the percentiles are left to the plain score
 * list under the chart, and the shape grows into the room that frees up.
 */
export function radarChartSvg({
  axes,
  scores,
  percentile,
  boxWidth,
  textZoom = 1,
  tier,
}: RadarChartInput): string {
  const width = WIDTH,
    height = HEIGHT;
  const cx = width / 2,
    cy = height / 2;
  const narrow = boxWidth < 480;
  const uu = width / Math.max(boxWidth, 200); // viewBox units per screen pixel
  const n = axes.length;
  const labelOf = (a: RadarAxis): string => (narrow && a.short) || a.label;
  const longest = Math.max(...axes.map((a) => labelOf(a).length + 2));
  // On a phone the label size is fixed first; the shape then takes whatever room the widest side
  // labels leave, so it is as big as each screen allows.
  const nameWanted = 13.5 * uu;
  const radius = narrow
    ? Math.max(
        NARROW_MIN_RADIUS,
        Math.min(
          NARROW_MAX_RADIUS,
          Math.floor((cx - 6 - longest * 0.6 * nameWanted) / (LABEL_FRAC * 0.95)),
        ),
      )
    : 150;
  const roomUnits = cx - radius * LABEL_FRAC * 0.95 - 6; // room beside the widest side labels
  const fsName = narrow ? Math.min(nameWanted, roomUnits / (longest * 0.6)) : 16;
  const fsVal = narrow ? Math.min(19 * uu, fsName * 1.5) : 31.5;
  const fsPct = narrow ? Math.min(12 * uu, fsName * 0.9) : 12.5;
  // With larger text on a phone the plain score list below the chart carries the numbers.
  const hideVals = narrow && textZoom > 1;
  const fontStyle = (size: number) => (narrow ? ` style="font-size:${size.toFixed(1)}px"` : "");

  const angleFor = (i: number) => (Math.PI * 2 * i) / n - Math.PI / 2;
  const pointAt = (i: number, frac: number): [number, number] => {
    const a = angleFor(i);
    return [cx + Math.cos(a) * radius * frac, cy + Math.sin(a) * radius * frac];
  };

  const svgClass = tier ? ` class="radar radar-tier-${tier}"` : ` class="radar"`;
  let svg = `<svg viewBox="0 0 ${width} ${height}" width="100%"${svgClass} style="max-width:560px;">`;

  let outer = "";
  for (let l = 1; l <= LEVELS; l++) {
    const frac = l / LEVELS;
    const pts: string[] = [];
    for (let i = 0; i < n; i++) pts.push(pointAt(i, frac).join(","));
    outer = pts.join(" ");
    svg += `<polygon class=${l === LEVELS ? '"grid-ring grid-ring-outer"' : '"grid-ring"'} points="${outer}"/>`;
  }
  // Three coloured runs chase each other round the outer ring.
  for (let k = 1; k <= 3; k++)
    svg += `<polygon class="ring-flow ring-flow-${k}" points="${outer}" pathLength="1"/>`;

  const top = axes.reduce(
    (best, a, i) => (scores[a.key]! > scores[axes[best]!.key]! ? i : best),
    0,
  );

  for (let i = 0; i < n; i++) {
    const axis = axes[i]!;
    const score = scores[axis.key]!;
    const [x, y] = pointAt(i, 1);
    svg += `<line class="grid-spoke" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/>`;
    const [lx, ly] = pointAt(i, LABEL_FRAC);
    const cosA = Math.cos(angleFor(i));
    const sinA = Math.sin(angleFor(i));
    const anchor = Math.abs(cosA) < 0.2 ? "middle" : cosA > 0 ? "start" : "end";
    // Value/percentile lines stack away from the centre, so upper-half labels
    // (Speed, straight up) don't drag their numbers back into the grid.
    const stackDir = sinA >= 0 ? 1 : -1;
    const topClass = i === top ? " axis-label-top" : "";
    svg += `<text class="axis-label axis-label-clickable${topClass}" data-explain="${axis.key}" x="${lx}" y="${ly}" text-anchor="${anchor}" dominant-baseline="middle"${fontStyle(fsName)}>${labelOf(axis)} ⓘ</text>`;
    const valY = narrow
      ? stackDir > 0
        ? ly + fsName * 0.65 + fsVal * 0.85
        : ly - fsName * 0.75
      : ly + stackDir * 30;
    const pctY = narrow
      ? stackDir > 0
        ? valY + fsPct * 1.3
        : valY - fsVal * 0.9 - fsPct * 0.1
      : ly + stackDir * 52;
    if (!hideVals)
      svg += `<text class="axis-value axis-n${i}" x="${lx}" y="${valY}" text-anchor="${anchor}"${fontStyle(fsVal)}>${score.toFixed(1)}</text>`;
    const pct = percentile(axis.key, score);
    if (pct !== null && !narrow) {
      svg += `<text class="axis-percentile" x="${lx}" y="${pctY}" text-anchor="${anchor}"${fontStyle(fsPct)}>${ordinal(pct)} pct.</text>`;
    }
  }

  const shapePts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const frac = Math.max(scores[axes[i]!.key]! / 10, 0.04);
    shapePts.push(pointAt(i, frac));
  }
  svg += `<polygon class="deck-shape" points="${shapePts.map((p) => p.join(",")).join(" ")}" pathLength="1"/>`;
  shapePts.forEach(([x, y], i) => {
    svg += `<circle class="deck-point axis-n${i}${i === top ? " deck-point-top" : ""}" cx="${x}" cy="${y}" r="4"/>`;
  });
  // The strongest axis wears a crystal, like the Archmage's gem.
  const [tx, ty] = shapePts[top]!;
  svg += `<g class="deck-crystal" transform="translate(${tx} ${ty})"><polygon points="0,-13 8,0 0,13 -8,0"/><polygon class="deck-crystal-facet" points="0,-13 3,0 0,13 -3,0"/></g>`;

  return svg + "</svg>";
}
