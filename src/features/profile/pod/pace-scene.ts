// The four corners of the pace chart as places: fog, embers, meadow and storm. Decoration only.
import { styleMap, svg } from "../../../ui/html.ts";

export interface Plot {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** A fixed scatter from 0 to 1, so the scene is the same every time. */
const scatter = (i: number, salt: number): number => {
  const n = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const range = (count: number) => Array.from({ length: count }, (_, i) => i);
const n1 = (value: number) => value.toFixed(1);

const GLOWS = [
  { id: "podGrindy", cx: 0, cy: 0, color: "var(--cyan)" },
  { id: "podCutthroat", cx: 1, cy: 0, color: "var(--danger)" },
  { id: "podRelaxed", cx: 0, cy: 1, color: "var(--leaf)" },
  { id: "podSudden", cx: 1, cy: 1, color: "var(--gold)" },
];

export function paceScene({ left, top, right, bottom }: Plot) {
  const [w, h] = [right - left, bottom - top];
  const blades = range(46)
    .map((i) => {
      const x = left + (i / 46) * w * 0.52;
      const tall = (10 + scatter(i, 1) * 24) * (1 - i / 60);
      const lean = (scatter(i, 2) - 0.5) * 14;
      return `M${n1(x)} ${bottom}q${n1(lean * 0.2)} ${n1(-tall * 0.6)} ${n1(lean)} ${n1(-tall)}q${n1(-lean * 0.4)} ${n1(tall * 0.5)} ${n1(3 - lean)} ${n1(tall)}z`;
    })
    .join("");
  return svg`<defs>
      <clipPath id="podPlotClip"><rect x=${left} y=${top} width=${w} height=${h} rx="8"/></clipPath>
      ${GLOWS.map(
        (g) => svg`<radialGradient id=${g.id} cx=${g.cx} cy=${g.cy} r="0.72">
          <stop offset="0" stop-color=${g.color} stop-opacity="0.42"/>
          <stop offset="0.55" stop-color=${g.color} stop-opacity="0.12"/>
          <stop offset="1" stop-color=${g.color} stop-opacity="0"/>
        </radialGradient>`,
      )}
      <radialGradient id="podFog">
        <stop offset="0" stop-color="var(--cyan)" stop-opacity="0.26"/>
        <stop offset="1" stop-color="var(--cyan)" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <g class="pod-scene" clip-path="url(#podPlotClip)" aria-hidden="true">
      <rect x=${left} y=${top} width=${w} height=${h} fill="var(--bg-slot)"/>
      ${GLOWS.map((g) => svg`<rect x=${left} y=${top} width=${w} height=${h} fill=${`url(#${g.id})`}/>`)}
      ${range(4).map(
        (i) => svg`<ellipse class="pod-fog" cx=${left + w * (0.1 + i * 0.1)} cy=${top + 34 + i * 32}
          rx=${120 - i * 12} ry=${20 + i * 3} fill="url(#podFog)" style=${styleMap({ animationDelay: `${-i * 4}s` })}/>`,
      )}
      ${range(18).map(
        (i) => svg`<circle class="pod-ember" cx=${n1(right - scatter(i, 3) ** 1.4 * w * 0.44)}
          cy=${n1(top + 12 + scatter(i, 4) * h * 0.42)} r=${n1(0.8 + scatter(i, 5) * 1.7)}
          style=${styleMap({ animationDelay: `${n1(-scatter(i, 6) * 7)}s` })}/>`,
      )}
      <path class="pod-meadow" d=${blades}/>
      <path class="pod-bolt" d=${`M${right - 26} ${bottom - h * 0.46}l-20 44 14 3-26 46 15 2-30 54 52-66-15-3 25-38-15-3z`}/>
      <path class="pod-bolt pod-bolt-far" d=${`M${right - 92} ${bottom - h * 0.3}l-11 28 9 2-17 34 34-42-10-2 11-20z`}/>
    </g>`;
}
