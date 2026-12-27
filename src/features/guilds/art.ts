// The lit, solid objects of War of the Guilds: enamelled badges, heraldic crests, wax seals and the Boon gem. The
// light always comes from the top left. The filters, masks and metals they share are drawn once, by artDefs().
import { svg, type TemplateResult } from "../../ui/html";
import { GUILD_IDS, type GuildId } from "../../data/guilds/guilds";
import { EMBLEMS } from "./emblems";

/** Bevels whatever it is given: a light along the edges that face the light, a shadow along the others. */
const relief = (id: string, depth: number): TemplateResult =>
  svg`<filter id=${id} color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation=${depth} result="height" />
    <feSpecularLighting in="height" surfaceScale=${depth * 3.6} specularConstant="1.15" specularExponent="24" lighting-color="#fff" result="lit">
      <feDistantLight azimuth="232" elevation="42" />
    </feSpecularLighting>
    <feSpecularLighting in="height" surfaceScale=${depth * 3.6} specularConstant="1.25" specularExponent="20" lighting-color="#fff" result="far">
      <feDistantLight azimuth="52" elevation="42" />
    </feSpecularLighting>
    <feColorMatrix in="far" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .85 0" result="dark" />
    <feMerge result="both"><feMergeNode in="dark" /><feMergeNode in="lit" /></feMerge>
    <feComposite in="both" in2="SourceAlpha" operator="in" />
  </filter>` as TemplateResult;

const metal = (id: string, stops: readonly (readonly [number, string])[]): TemplateResult =>
  svg`<linearGradient id=${id} x1="0" y1="0" x2="1" y2="1">${stops.map(
    ([at, colour]) => svg`<stop offset=${at} stop-color=${colour} />`,
  )}</linearGradient>` as TemplateResult;

const SHIELD = "M50 3Q66 13 93 12 97 72 50 97 3 72 7 12 34 13 50 3z";

export const artDefs = (): TemplateResult =>
  svg`<svg class="wg-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
    ${relief("wg-relief", 0.9)}${relief("wg-relief-wax", 1.5)}
    <filter id="wg-grain" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".05 .09" numOctaves="3" seed="4" result="noise" />
      <feDiffuseLighting in="noise" surfaceScale="2.4" diffuseConstant="1.1" lighting-color="#fff" result="lumps"><feDistantLight azimuth="232" elevation="52" /></feDiffuseLighting>
      <feComposite in="lumps" in2="SourceAlpha" operator="in" />
    </filter>
    ${metal("wg-gold", [
      [0, "#fff3c4"],
      [0.22, "#d9ad4c"],
      [0.45, "#8a5f1c"],
      [0.6, "#f0cf7c"],
      [0.8, "#a87a2b"],
      [1, "#5c3c10"],
    ])}
    ${metal("wg-leaf", [
      [0, "#fffbe6"],
      [0.5, "#f1d995"],
      [1, "#c99b45"],
    ])}
    <radialGradient id="wg-dome" cx=".34" cy=".26" r=".85">
      <stop offset="0" stop-color="#fff" stop-opacity=".42" /><stop offset=".38" stop-color="#fff" stop-opacity=".04" />
      <stop offset=".7" stop-color="#000" stop-opacity=".18" /><stop offset="1" stop-color="#000" stop-opacity=".58" />
    </radialGradient>
    <linearGradient id="wg-gloss" x1="0" y1="0" x2=".5" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".5" /><stop offset=".42" stop-color="#fff" stop-opacity=".07" />
      <stop offset=".43" stop-color="#fff" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="wg-table-cut" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff2bd" /><stop offset=".3" stop-color="#f2a92f" /><stop offset=".62" stop-color="#a14f0b" /><stop offset="1" stop-color="#f4b850" />
    </linearGradient>
    ${GUILD_IDS.map((guild) => svg`<mask id=${`wg-m-${guild}`} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">${EMBLEMS[guild]()}</mask>`)}
  </defs></svg>` as TemplateResult;

/** An emblem at a place and size: its colour, a shadow under it, then the light on its edges. */
const emblem = (
  guild: GuildId,
  at: string,
  fill: string,
  filter: string,
  shadow: number,
): TemplateResult => {
  const shape = (paint: string) =>
    svg`<rect width="64" height="64" fill=${paint} mask=${`url(#wg-m-${guild})`} />`;
  return svg`<g transform=${at}>
    <g transform=${`translate(${shadow} ${shadow * 1.5})`} opacity=".6">${shape("#000")}</g>${shape(fill)}<g filter=${`url(#${filter})`}>${shape("#000")}</g>
  </g>` as TemplateResult;
};

const lit = (shape: TemplateResult, filter = "wg-relief"): TemplateResult =>
  svg`${shape}<g filter=${`url(#${filter})`}>${shape}</g>` as TemplateResult;

/** A round enamel badge in a gold rim. */
export const badge = (guild: GuildId): TemplateResult =>
  svg`<svg class="wg-sigil" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="49" fill="url(#wg-gold)" /><circle cx="50" cy="50" r="42" fill="#1a1006" />
    <path class="wg-enamel" d="M50 10a40 40 0 0 0 0 80z" /><path class="wg-enamel-b" d="M50 10a40 40 0 0 1 0 80z" /><circle cx="50" cy="50" r="40" fill="url(#wg-dome)" />
    ${emblem(guild, "translate(20 20) scale(.94)", "url(#wg-leaf)", "wg-relief", 1.2)}
  </svg>` as TemplateResult;

/** A shield parted in the guild's two colours, with a beaded gold rim. */
export const crest = (guild: GuildId): TemplateResult =>
  svg`<svg class="wg-sigil" viewBox="0 0 100 100" aria-hidden="true">
    ${lit(svg`<path d=${SHIELD} fill="url(#wg-gold)" />` as TemplateResult)}
    <path d=${SHIELD} transform="translate(8 8) scale(.84)" fill="#1a1006" />
    <g transform="translate(9.5 9.5) scale(.81)">
      <path class="wg-enamel" d="M50 3Q34 13 7 12 3 72 50 97z" /><path class="wg-enamel-b" d="M50 3Q66 13 93 12 97 72 50 97z" />
      <path class="wg-engraved" d="M14 17v40M21 16v53M28 14v63M35 12v72M42 9v81" />
      <path class="wg-engraved" d="M52 18h40M52 27h41M52 36h40M52 45h39M52 54h36M52 63h32M52 72h26M52 81h18" />
      <path d=${SHIELD} fill="url(#wg-dome)" /><path d=${SHIELD} fill="url(#wg-gloss)" />
    </g>
    <path class="wg-beads" d=${SHIELD} transform="translate(4 4) scale(.92)" />
    ${emblem(guild, "translate(21 19) scale(.9)", "url(#wg-leaf)", "wg-relief", 1.3)}
  </svg>` as TemplateResult;

const BLOB =
  "M49 3c9-2 16 3 24 6s17 8 20 17-1 15 2 24-1 18-6 24c-4 5-3 13-9 18-5 4-9-1-15 1-8 3-15 5-24 2s-18-3-25-10S9 71 5 62s1-15 0-24S9 21 16 15s23-10 33-12z";
const RING =
  "M50 12a38 38 0 1 0 0 76 38 38 0 1 0 0-76zM50 17.5a32.5 32.5 0 1 1 0 65 32.5 32.5 0 1 1 0-65z";

/** A guild's seal: poured wax with a pressed disc, the emblem standing up out of it in the same wax. */
export const waxSeal = (guild: GuildId): TemplateResult =>
  svg`<svg class="wg-wax" viewBox="0 0 100 100" aria-hidden="true">
    <path class="wg-wax-fill" d=${BLOB} /><path d=${BLOB} fill="#000" filter="url(#wg-grain)" class="wg-wax-grain" />
    <path d=${BLOB} fill="url(#wg-dome)" /><g filter="url(#wg-relief-wax)"><path d=${BLOB} /></g>
    <circle cx="50" cy="50" r="33" fill="#000" opacity=".26" /><path d="M20 38a32.5 32.5 0 0 1 56-9" class="wg-press" />
    ${lit(svg`<path class="wg-wax-ring" fill-rule="evenodd" d=${RING} />` as TemplateResult, "wg-relief-wax")}
    ${emblem(guild, "translate(25 24.5) scale(.78)", "var(--wg-wax-hi)", "wg-relief", 1.1)}
  </svg>` as TemplateResult;

// The gem: an upright emerald cut. Each tier is an octagon; the facets between two tiers are lit by the way they face.
const octagon = (w: number, h: number, c: number): [number, number][] =>
  [
    [-w + c, -h],
    [w - c, -h],
    [w, -h + c],
    [w, h - c],
    [w - c, h],
    [-w + c, h],
    [-w, h - c],
    [-w, -h + c],
  ].map(([x, y]) => [40 + x!, 50 + y!]);
const TIERS = [octagon(30, 40, 13), octagon(23, 33, 10.5), octagon(16.5, 26, 8)];
/** Top, top right, right … Bright where a facet faces the light, and again opposite, where it comes back out. */
const FACETS = [
  ["#ffe9a6", "#c9770f", "#8a3f06", "#5c2604", "#b8640c", "#e59a26", "#f7c257", "#fff6d2"],
  ["#d98a1a", "#f9d27a", "#c26a0c", "#f0ab38", "#fbdc8c", "#8c4306", "#a85a0a", "#e8a02c"],
];
const points = (list: readonly (readonly number[])[]): string =>
  list.map((p) => p.join(",")).join(" ");

/** The mark of every Boon, whichever guild gives it: a cut gem in a gold setting. */
export const boonGem = (): TemplateResult =>
  svg`<svg class="wg-gem" viewBox="0 0 80 100" aria-hidden="true">
    ${lit(svg`<polygon points=${points(octagon(38, 48, 16))} fill="url(#wg-gold)" />` as TemplateResult)}
    <polygon points=${points(octagon(32, 42, 14))} fill="#2a1403" />
    ${FACETS.map((tier, t) =>
      tier.map((fill, i) => {
        const [out, inn] = [TIERS[t]!, TIERS[t + 1]!];
        const next = (i + 1) % 8;
        return svg`<polygon points=${points([out[i]!, out[next]!, inn[next]!, inn[i]!])} fill=${fill} stroke="#fff3c9" stroke-opacity=".35" stroke-width=".5" />`;
      }),
    )}
    <polygon points=${points(TIERS[2]!)} fill="url(#wg-table-cut)" stroke="#fff3c9" stroke-width=".7" />
    <path d="M31.500 24 40 44 48.500 24zM31.500 76 40 56 48.500 76z" fill="#fff" opacity=".2" />
    <path d="M23.500 32 40 44v12L23.500 68z" fill="#5a2503" opacity=".45" /><path d="M56.500 32 40 44v12l16.500 12z" fill="#ffdf8e" opacity=".3" />
    <path d="M26 30 43 25 31 60 24.500 62z" fill="#fff" opacity=".34" />
    ${[
      [16, 15],
      [64, 15],
      [16, 85],
      [64, 85],
    ].map(([x, y]) =>
      lit(svg`<circle cx=${x} cy=${y} r="6" fill="url(#wg-gold)" />` as TemplateResult),
    )}
    <path d="m24 14 1.800 6.200L32 22l-6.200 1.800L24 30l-1.800-6.200L16 22l6.200-1.800z" fill="#fff" />
  </svg>` as TemplateResult;
