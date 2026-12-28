// The pod's pace and Venom chart: every deck as its commander's art, ringed in its player's colour.
import { svg } from "../../../ui/html.ts";
import type { PodDeck } from "./stats.ts";

export const WIDTH = 400;
const HEIGHT = 390;
const PLOT = { left: 34, top: 10, right: 390, bottom: 352 };

export interface Dot {
  /** Where the deck's scores put it. */
  x: number;
  y: number;
  /** Where it is drawn, once overlapping dots have moved apart. */
  dx: number;
  dy: number;
}

/** Nudges overlapping dots apart, keeping them inside the plot and near their real place. */
export function spreadDots(points: readonly { x: number; y: number }[], radius: number): Dot[] {
  const dots = points.map(({ x, y }) => ({ x, y, dx: x, dy: y }));
  const apart = radius * 2 + 1;
  const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
  for (let round = 0; round < 80; round++) {
    let moved = false;
    for (let i = 0; i < dots.length; i++)
      for (let j = i + 1; j < dots.length; j++) {
        const [a, b] = [dots[i]!, dots[j]!];
        let [vx, vy] = [b.dx - a.dx, b.dy - a.dy];
        let gap = Math.hypot(vx, vy);
        if (gap >= apart) continue;
        if (gap < 0.01) {
          // Same place: a fixed angle per dot, so the chart looks the same every time.
          [vx, vy] = [Math.cos(j * 2.4), Math.sin(j * 2.4)];
          gap = 1;
        }
        const push = (apart - Math.min(gap, apart)) / 2 / gap;
        a.dx -= vx * push;
        a.dy -= vy * push;
        b.dx += vx * push;
        b.dy += vy * push;
        moved = true;
      }
    for (const dot of dots) {
      dot.dx = clamp(dot.dx, PLOT.left + radius, PLOT.right - radius);
      dot.dy = clamp(dot.dy, PLOT.top + radius, PLOT.bottom - radius);
    }
    if (!moved) break;
  }
  return dots;
}

const CORNERS = [
  { name: "Grindy", x: 0, y: 0, color: "var(--cyan)" },
  { name: "Cutthroat", x: 1, y: 0, color: "var(--danger)" },
  { name: "Relaxed", x: 0, y: 1, color: "var(--leaf)" },
  { name: "Sudden", x: 1, y: 1, color: "var(--gold)" },
];

export function paceChart(
  decks: readonly PodDeck[],
  colorOf: (owner: string) => string,
  artOf: (commander: string) => string | undefined,
  highlighted: string | null,
  open: (deck: PodDeck) => void,
) {
  const radius = decks.length <= 16 ? 15 : decks.length <= 40 ? 12 : decks.length <= 90 ? 9 : 6;
  const [w, h] = [PLOT.right - PLOT.left, PLOT.bottom - PLOT.top];
  const dots = spreadDots(
    decks.map((deck) => ({
      x: PLOT.left + ((deck.pace - 1) / 9) * w,
      y: PLOT.bottom - ((deck.scores.disruption - 1) / 9) * h,
    })),
    radius,
  );
  const inner = radius - 1.5;
  return svg`<svg viewBox=${`0 0 ${WIDTH} ${HEIGHT}`} class="pod-pace" role="group"
      aria-label="Every deck by pace and Venom">
    <defs><clipPath id="podDotClip" clipPathUnits="objectBoundingBox"><circle cx="0.5" cy="0.5" r="0.5"/></clipPath></defs>
    ${CORNERS.map(
      (c) => svg`
      <rect x=${PLOT.left + (c.x * w) / 2} y=${PLOT.top + (c.y * h) / 2} width=${w / 2} height=${h / 2}
        fill=${c.color} fill-opacity="0.07"/>
      <text class="pod-pace-corner" x=${c.x ? PLOT.right - 8 : PLOT.left + 8}
        y=${c.y ? PLOT.bottom - 9 : PLOT.top + 18} text-anchor=${c.x ? "end" : "start"}>${c.name}</text>`,
    )}
    <path d=${`M${PLOT.left + w / 2} ${PLOT.top}V${PLOT.bottom}M${PLOT.left} ${PLOT.top + h / 2}H${PLOT.right}`}
      stroke="var(--line)" stroke-dasharray="3,4" fill="none"/>
    <rect x=${PLOT.left} y=${PLOT.top} width=${w} height=${h} fill="none" stroke="var(--line)"/>
    <text class="pod-pace-axis" x=${PLOT.left + w / 2} y=${HEIGHT - 12} text-anchor="middle">Pace: gradual → sudden</text>
    <text class="pod-pace-axis" x="16" y=${PLOT.top + h / 2} text-anchor="middle"
      transform=${`rotate(-90 16 ${PLOT.top + h / 2})`}>Venom: mild → deadly</text>
    ${dots.map((dot) =>
      Math.hypot(dot.dx - dot.x, dot.dy - dot.y) > radius
        ? svg`<path class="pod-pace-lead" d=${`M${dot.x} ${dot.y}L${dot.dx} ${dot.dy}`}/>`
        : null,
    )}
    ${decks.map((deck, i) => {
      const dot = dots[i]!;
      const art = artOf(deck.commander);
      const color = colorOf(deck.owner);
      const dim = highlighted !== null && deck.owner !== highlighted;
      return svg`<g class=${`pod-dot${dim ? " pod-dim" : ""}`} data-deck-idx=${deck.id} role="button"
          tabindex="0" aria-label=${`${deck.label}, ${deck.ownerName}. Pace ${deck.pace.toFixed(1)}, Venom ${deck.scores.disruption.toFixed(1)}`}
          @click=${() => open(deck)}
          @keydown=${(event: KeyboardEvent) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            open(deck);
          }}>
        <circle cx=${dot.dx} cy=${dot.dy} r=${inner} fill=${color} stroke=${color} stroke-width="3"/>
        ${
          art && radius > 6
            ? svg`<image href=${art} x=${dot.dx - inner} y=${dot.dy - inner} width=${inner * 2}
                height=${inner * 2} preserveAspectRatio="xMidYMid slice" clip-path="url(#podDotClip)"/>`
            : null
        }
      </g>`;
    })}
  </svg>`;
}
