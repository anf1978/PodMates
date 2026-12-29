// The pod's pace and Venom chart: every deck as its commander's art, ringed in its player's colour.
import { styleMap, svg } from "../../../ui/html.ts";
import { paceScene } from "./pace-scene.ts";
import type { PodDeck } from "./stats.ts";

export const WIDTH = 400;
const HEIGHT = 440;
const PLOT = { left: 34, top: 10, right: 390, bottom: 402 };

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

export interface Label {
  text: string;
  x: number;
  y: number;
}

const LABEL_SIZE = 13;

/** A deck's name beside its dot, tried on each side in turn; left out where nothing is free. */
export function placeLabels(
  dots: readonly { text: string; dx: number; dy: number }[],
  radius: number,
): (Label | null)[] {
  type Box = [left: number, top: number, right: number, bottom: number];
  const taken: Box[] = dots.map((d) => [
    d.dx - radius,
    d.dy - radius,
    d.dx + radius,
    d.dy + radius,
  ]);
  return dots.map(({ text, dx, dy }) => {
    const half = (text.length * LABEL_SIZE * 0.56) / 2;
    const [side, drop] = [radius + 4 + half, radius + LABEL_SIZE];
    for (const [x, y] of [
      [dx, dy + drop],
      [dx, dy - radius - 5],
      [dx + side, dy + 4],
      [dx - side, dy + 4],
    ] as const) {
      const box: Box = [x - half, y - LABEL_SIZE + 3, x + half, y + 3];
      if (box[0] < PLOT.left || box[2] > PLOT.right) continue;
      if (box[1] < PLOT.top || box[3] > PLOT.bottom) continue;
      if (taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1]))
        continue;
      taken.push(box);
      return { text, x, y };
    }
    return null;
  });
}

const shortName = (label: string): string => {
  const name = label.split(/,| \/ /)[0]!.trim();
  return name.length > 18 ? `${name.slice(0, 17)}…` : name;
};

const CORNERS = [
  { name: "Grindy", x: 0, y: 0 },
  { name: "Cutthroat", x: 1, y: 0 },
  { name: "Relaxed", x: 0, y: 1 },
  { name: "Sudden", x: 1, y: 1 },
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
  const sparks = decks.map((deck) => deck.spark);
  const [least, most] = [Math.min(...sparks), Math.max(...sparks)];
  const [midX, midY] = [PLOT.left + w / 2, PLOT.top + h / 2];
  const grow = 1.2;
  const chosen = decks.flatMap((deck, i) =>
    deck.owner === highlighted
      ? [{ text: shortName(deck.label), dx: dots[i]!.dx, dy: dots[i]!.dy }]
      : [],
  );
  const labels = placeLabels(chosen, radius * grow).filter((label) => label !== null);
  return svg`<svg viewBox=${`0 0 ${WIDTH} ${HEIGHT}`} class="pod-pace" role="group"
      aria-label="Every deck by pace and Venom">
    <defs><clipPath id="podDotClip" clipPathUnits="objectBoundingBox"><circle cx="0.5" cy="0.5" r="0.5"/></clipPath></defs>
    ${paceScene(PLOT)}
    <path d=${`M${midX} ${PLOT.top}V${PLOT.bottom}M${PLOT.left} ${midY}H${PLOT.right}`}
      stroke="var(--line-strong)" stroke-dasharray="3,5" fill="none"/>
    <rect x=${PLOT.left} y=${PLOT.top} width=${w} height=${h} rx="8" fill="none" stroke="var(--line-strong)"/>
    ${CORNERS.map(
      (c) => svg`<text class="pod-pace-corner" x=${c.x ? PLOT.right - 10 : PLOT.left + 10}
        y=${c.y ? PLOT.bottom - 11 : PLOT.top + 22} text-anchor=${c.x ? "end" : "start"}>${c.name}</text>`,
    )}
    <text class="pod-pace-axis" x=${midX} y=${HEIGHT - 12} text-anchor="middle">Pace: gradual → sudden</text>
    <text class="pod-pace-axis" x="16" y=${midY} text-anchor="middle"
      transform=${`rotate(-90 16 ${midY})`}>Venom: mild → deadly</text>
    ${dots.map((dot) =>
      Math.hypot(dot.dx - dot.x, dot.dy - dot.y) > radius
        ? svg`<path class="pod-pace-lead" d=${`M${dot.x} ${dot.y}L${dot.dx} ${dot.dy}`}/>`
        : null,
    )}
    ${decks.map((deck, i) => {
      const dot = dots[i]!;
      const art = artOf(deck.commander);
      const color = colorOf(deck.owner);
      const state =
        highlighted === null ? "" : deck.owner === highlighted ? " pod-lit" : " pod-dim";
      const heat = most > least ? (deck.spark - least) / (most - least) : 0;
      return svg`<g class=${`pod-dot${state}`} data-deck-idx=${deck.id} role="button"
          tabindex="0" aria-label=${`${deck.label}, ${deck.ownerName}. Pace ${deck.pace.toFixed(1)}, Venom ${deck.scores.disruption.toFixed(1)}`}
          @click=${() => open(deck)}
          @keydown=${(event: KeyboardEvent) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            open(deck);
          }}>
        <g class="pod-dot-glide" style=${styleMap({
          "--from-x": `${((midX - dot.dx) * 0.8).toFixed(1)}px`,
          "--from-y": `${((midY - dot.dy) * 0.8).toFixed(1)}px`,
          animationDelay: `${Math.min(500, i * 18)}ms`,
        })}>
        ${
          heat > 0.45
            ? svg`<circle cx=${dot.dx} cy=${dot.dy} r=${radius * 1.75} fill=${color} fill-opacity=${(heat * 0.16).toFixed(2)}/>
              <circle cx=${dot.dx} cy=${dot.dy} r=${radius * 1.35} fill=${color} fill-opacity=${(heat * 0.34).toFixed(2)}/>`
            : null
        }
        <circle class="pod-dot-ring" cx=${dot.dx} cy=${dot.dy} r=${inner} fill=${color} stroke=${color} stroke-width="3"/>
        ${
          art && radius > 6
            ? svg`<image href=${art} x=${dot.dx - inner} y=${dot.dy - inner} width=${inner * 2}
                height=${inner * 2} preserveAspectRatio="xMidYMid slice" clip-path="url(#podDotClip)"/>`
            : null
        }
        </g>
      </g>`;
    })}
    ${labels.map((label) => svg`<text class="pod-dot-name" x=${label.x} y=${label.y} text-anchor="middle" aria-hidden="true">${label.text}</text>`)}
  </svg>`;
}
