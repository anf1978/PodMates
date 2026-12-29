// The pod profile's small charts: radar, rings and bars. Colours come from the players and mana.
import { html, styleMap, svg } from "../../../ui/html.ts";
import { POD_AXES, type AxisValues } from "./stats.ts";

export interface RadarSeries {
  name: string;
  color: string;
  values: AxisValues;
}

/**
 * One glowing shape per series over the five axes, on a band from `range.low` to `range.high`.
 * The values are listed for screen readers.
 */
export function podRadar(
  series: readonly RadarSeries[],
  range?: { low: AxisValues; high: AxisValues },
) {
  const [cx, cy, radius] = [150, 142, 108];
  const at = (i: number, frac: number): [number, number] => {
    const angle = (Math.PI * 2 * i) / POD_AXES.length - Math.PI / 2;
    return [cx + Math.cos(angle) * radius * frac, cy + Math.sin(angle) * radius * frac];
  };
  const shape = (frac: (i: number) => number) =>
    POD_AXES.map((_, i) =>
      at(i, frac(i))
        .map((n) => n.toFixed(1))
        .join(","),
    ).join(" ");
  const outline = (values: AxisValues) =>
    shape((i) => Math.max(0.04, values[POD_AXES[i]!.key] / 10));
  const described = series
    .map(
      (s) =>
        `${s.name}: ${POD_AXES.map((a) => `${a.label} ${s.values[a.key].toFixed(1)}`).join(", ")}`,
    )
    .join(". ");
  // Labels sit in the free corners around the shape, which leaves the shape the full width.
  const labels: [number, number, string][] = [
    [cx, 14, "middle"],
    [298, 84, "end"],
    [214, 249, "middle"],
    [86, 249, "middle"],
    [2, 84, "start"],
  ];
  return svg`<svg viewBox="0 0 300 268" class="pod-radar" role="img" aria-label=${described}>
    ${[1, 0.75, 0.5, 0.25].map((level) => svg`<polygon class="pod-radar-grid" points=${shape(() => level)}/>`)}
    ${POD_AXES.map((_, i) => {
      const [x, y] = at(i, 1);
      return svg`<line class="pod-radar-grid" x1=${cx} y1=${cy} x2=${x} y2=${y}/>`;
    })}
    <g class="pod-radar-draw">
      ${
        range
          ? svg`<path class="pod-radar-band" fill-rule="evenodd"
              d=${`M${outline(range.high)}ZM${outline(range.low)}Z`}/>`
          : null
      }
      ${series.map(
        (s) => svg`<polygon class="pod-radar-glow" stroke=${s.color} points=${outline(s.values)}/>
          <polygon class="pod-radar-shape" fill=${s.color} stroke=${s.color} points=${outline(s.values)}/>
          ${POD_AXES.map((axis, i) => {
            const [x, y] = at(i, Math.max(0.04, s.values[axis.key] / 10));
            return svg`<circle cx=${x} cy=${y} r="3.2" fill=${s.color}/>`;
          })}`,
      )}
    </g>
    ${POD_AXES.map((axis, i) => {
      const [x, y, anchor] = labels[i]!;
      const values = series.map((s) => s.values[axis.key].toFixed(1)).join(" / ");
      return svg`<text class="pod-radar-value" x=${x} y=${y} text-anchor=${anchor}>${values}</text>
        <text class="pod-radar-label" x=${x} y=${y + 14} text-anchor=${anchor}>${axis.short}</text>`;
    })}
  </svg>`;
}

export interface BarRow {
  key: string;
  label: unknown;
  value: number;
  shown: string;
  color?: string;
  dim?: boolean;
}

/** Labelled horizontal bars; the longest fills the row unless `max` is given. */
export function barRows(rows: readonly BarRow[], max?: number) {
  const longest = max ?? Math.max(1, ...rows.map((row) => row.value));
  return html`<ul class="pod-bars">
    ${rows.map(
      (row) =>
        html`<li class=${row.dim ? "pod-dim" : ""}>
          <span class="pod-bar-label">${row.label}</span>
          <span class="pod-bar-track" aria-hidden="true"
            ><i
              style=${styleMap({
                width: `${Math.max(2, Math.min(100, (row.value / longest) * 100))}%`,
                background: row.color || "var(--gold)",
              })}
            ></i
          ></span>
          <span class="pod-bar-value">${row.shown}</span>
        </li>`,
    )}
  </ul>`;
}

export function monthBars(months: readonly { label: string; count: number }[]) {
  const max = Math.max(1, ...months.map((month) => month.count));
  return html`<ol class="pod-months">
    ${months.map(
      (month) =>
        html`<li>
          <span class="pod-month-count">${month.count || ""}</span>
          <i style=${styleMap({ height: `${(month.count / max) * 74}px` })} aria-hidden="true"></i>
          <span class="pod-month-label">${month.label}</span>
        </li>`,
    )}
  </ol>`;
}
