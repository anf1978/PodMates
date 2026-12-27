// War of the Guilds emblems: our own heraldry (not Wizards' guild symbols), one per guild, on a 64 × 64 field.
// Each is a mask: white is raised metal or wax, black is a cut through it, so the relief filter in art.ts lights
// every edge of every feather, coin and leaf.
import { svg, type TemplateResult } from "../../ui/html";
import type { GuildId } from "../../data/guilds/guilds";

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
const turn = (angle: number, x = 32, y = 32): string => `rotate(${angle} ${x} ${y})`;
/** A wing's feathers and other shapes that come in mirrored pairs. */
const pair = (shape: () => TemplateResult): TemplateResult =>
  svg`<g>${shape()}</g><g transform="matrix(-1 0 0 1 64 0)">${shape()}</g>` as TemplateResult;

const club = (): TemplateResult =>
  svg`<path class="wg-w" d="M29 63 28 29q-7-8-6-17Q24 2 32 2t10 10q1 9-6 17l-1 34z" />
    <path class="wg-w" d="m23 8-7-4 5 9zM41 8l7-4-5 9zM22 19l-8 0 9 6zM42 19l8 0-9 6z" />
    <path class="wg-c" d="M27 30l10 3M27 35l10 3M28 52l8 3M28 56l8 3" />
    <path class="wg-k" d="m29 8 3 5-5 2zM36 14l2 6-5-1z" />` as TemplateResult;

const coin = (y: number, dx: number): TemplateResult =>
  svg`<path class="wg-w" d=${`M${10 + dx} ${y}v7a22 8 0 0 0 44 0v-7a22 8 0 0 0-44 0z`} />
    <path class="wg-c" d=${`M${10 + dx} ${y}a22 8 0 0 0 44 0`} />
    ${range(9).map((i) => {
      const x = 14 + dx + i * 4.5;
      const drop = 8 * Math.sqrt(Math.max(0, 1 - ((x - 32 - dx) / 22) ** 2));
      return svg`<path class="wg-h" d=${`M${x} ${(y + drop + 1.8).toFixed(1)}v4`} />`;
    })}` as TemplateResult;

const STRAND = (phase: number): string =>
  range(30)
    .map((i) => {
      const y = 2 + (i * 60) / 29;
      return `${i ? "L" : "M"}${(32 + 15 * Math.cos((y / 40) * Math.PI * 2 + phase)).toFixed(1)} ${y.toFixed(1)}`;
    })
    .join("");

export const EMBLEMS: Readonly<Record<GuildId, () => TemplateResult>> = {
  // Scales on a fluted column, under a small sun.
  azorius: () =>
    svg`${range(8).map((i) => svg`<path class="wg-w" d="M32 .5l1.5 4h-3z" transform=${turn(i * 45, 32, 8)} />`)}
      <circle class="wg-w" cx="32" cy="8" r="4" />
      <path class="wg-w" d="M6 19q13-7 24-2h4q11-5 24 2l-1 4q-12-5-22-1h-6q-10-4-22 1z" />
      <path class="wg-w" d="M28 22h8v28h-8zM25 50h14v5H25zM19 56h26v6H19z" />
      <path class="wg-c" d="M30.7 25v23M33.4 25v23" />
      ${pair(
        () => svg`<path class="wg-l" d="M10 21 4 41M10 21l6 20M10 21v20" />
          <path class="wg-w" d="M0 41h20a10 9 0 0 1-20 0z" /><path class="wg-c" d="M3 44.5h14" />`,
      )}` as TemplateResult,
  // An eye with a keyhole for a pupil, weeping daggers.
  dimir: () =>
    svg`<path class="wg-w" d="M1 29Q32-5 63 29 32 63 1 29z" /><path class="wg-k" d="M8 29q24-24 48 0-24 24-48 0z" />
      <circle class="wg-w" cx="32" cy="29" r="13.5" />
      ${range(18).map((i) => svg`<path class="wg-h" d="M32 17v4" transform=${turn(i * 20, 32, 29)} />`)}
      <path class="wg-k" d="M32 20.5a5 5 0 0 1 2.6 9.3l2.4 8H27l2.4-8A5 5 0 0 1 32 20.5z" />
      <path class="wg-w" d="m32 48 3 5-3 11-3-11zM17 45l3 4-1 9-4-8zM47 45l-3 4 1 9 4-8z" />` as TemplateResult,
  // A grinning mask in a three-horned jester's cap.
  rakdos: () =>
    svg`<path class="wg-w" d="M12 36C13 24 9 17 3 18 9 7 20 11 24 23 23 13 26 7 32 3c6 4 9 10 8 20C44 11 55 7 61 18c-6-1-10 6-9 18q-20-8-40 0z" />
      <path class="wg-c" d="M24 23q2 5 1 9M40 23q-2 5-1 9" />
      <circle class="wg-w wg-o" cx="4" cy="20" r="4" /><circle class="wg-w wg-o" cx="60" cy="20" r="4" /><circle class="wg-w wg-o" cx="32" cy="4.5" r="4" />
      <path class="wg-w" d="M13 38.5q19-8 38 0Q51 55 32 63 13 55 13 38.5z" />
      <path class="wg-k" d="m18 41 11 4.5q-6 4.5-11-4.5zM46 41l-11 4.5q6 4.5 11-4.5zM18.5 49.5Q32 57 45.5 49.5 42 60 32 60T18.5 49.5z" />
      <path class="wg-w" d="m22 51.5 3 4 2-2.5 3 5 2-4 2 4 3-5 2 2.5 3-4-5 7-5 1.5-5-1.5z" />` as TemplateResult,
  // Two spiked clubs, crossed, one strapped over the other.
  gruul: () =>
    svg`<g transform=${turn(-38, 32, 36)}>${club()}</g>
      <g transform=${turn(38, 32, 36)}><path class="wg-k wg-o" d="M28 60V31h8v29z" />${club()}</g>` as TemplateResult,
  // A tree whose crown is a ring of veined leaves.
  selesnya: () =>
    svg`<path class="wg-w" d="M30 26h4q0 20 3 27 4 6 14 9-10 0-16-4l-3 5-3-5q-6 4-16 4 10-3 14-9 3-7 3-27z" />
      ${[-112, 112, -80, 80, -48, 48, -18, 18].map(
        (
          a,
        ) => svg`<g transform=${turn(a, 32, 30)}><path class="wg-w wg-o" d="M32 28Q21 15 32 1q11 14 0 27z" />
          <path class="wg-h" d="M32 25V6M32 20l4-4M32 20l-4-4M32 14l3-3M32 14l-3-3" /></g>`,
      )}
      <circle class="wg-w wg-o" cx="32" cy="29" r="4.5" />` as TemplateResult,
  // A leaning stack of coins, the top one stamped.
  orzhov: () =>
    svg`${coin(51, 0)}${coin(41, 2)}${coin(31, -1)}${coin(21, 1)}
      <ellipse class="wg-c" cx="33" cy="21" rx="17" ry="5.6" />
      <path class="wg-k" d="m33 16.6 2.4 3 6.6.1-5.4 1.9 2 3.1-5.6-1.8-5.6 1.8 2-3.1-5.4-1.9 6.6-.1z" />
      <path class="wg-w" d="m33 0 1.6 5.4L40 7l-5.4 1.6L33 14l-1.6-5.4L26 7l5.4-1.6z" />` as TemplateResult,
  // A flask with lightning caught in it.
  izzet: () =>
    svg`<path class="wg-w" d="M23 2h18v5h-3v14l17 32q4 10-6 10H15q-10 0-6-10l17-32V7h-3z" />
      <path class="wg-c" d="M26 9.5h12M26 14h5M26 18h7" />
      <path class="wg-k" d="M37 23 22 43h8l-6 16 19-22h-9l7-14z" />
      <circle class="wg-k" cx="17" cy="52" r="2.6" /><circle class="wg-k" cx="45" cy="50" r="3" /><circle class="wg-k" cx="40" cy="57" r="1.8" />
      <circle class="wg-w" cx="50" cy="14" r="3" /><circle class="wg-w" cx="55" cy="6" r="2" />` as TemplateResult,
  // Toadstools, gills and all.
  golgari: () =>
    svg`<path class="wg-w" d="M25 41h13q-1 12 7 22H18q8-10 7-22z" /><path class="wg-c" d="M29 47q0 9-3 14M34 47q1 9 4 14" />
      <path class="wg-w wg-o" d="M50 45h5q-1 9 3 18H46q5-8 4-18z" />
      <path class="wg-w wg-o" d="M41 46q2-9 11-9t11 9q-11 4-22 0z" />
      <path class="wg-w" d="M9 36q22 7 46 0-8 9-23 9T9 36z" />
      ${range(9).map((i) => svg`<path class="wg-h" d=${`M${14 + i * 4.5} 37.5l${(4 - i) * 0.9} 6`} />`)}
      <path class="wg-w wg-o" d="M2 32Q4 3 32 2q28 1 29 30-29 9-59 0z" />
      <ellipse class="wg-k" cx="20" cy="17" rx="5" ry="4" /><ellipse class="wg-k" cx="37" cy="11" rx="4" ry="2.6" />
      <ellipse class="wg-k" cx="46" cy="23" rx="5" ry="3.6" /><ellipse class="wg-k" cx="31" cy="26" rx="3.6" ry="2.6" /><ellipse class="wg-k" cx="10" cy="28" rx="2.6" ry="2.2" />` as TemplateResult,
  // A sword between two wings.
  boros: () =>
    svg`${pair(
      () => svg`<path class="wg-w wg-o" d="M28 45Q15 46 9 36q9 3 19 1z" /><path class="wg-w wg-o" d="M28 40Q11 40 5 26q9 7 23 6z" />
        <path class="wg-w wg-o" d="M28 35Q8 33 2 15q11 11 26 12z" /><path class="wg-w wg-o" d="M28 30Q8 24 3 4q10 13 25 16z" />
        <path class="wg-h" d="M9 13q8 9 17 12M8 23q8 6 18 7M11 32q7 4 15 4" />`,
    )}
      <path class="wg-w wg-o" d="m32 0 4.5 8v35h-9V8z" /><path class="wg-h" d="M32 6v36" />
      <path class="wg-w wg-o" d="M19 43q13 3 26 0l1 5q-14 2-28 0z" /><path class="wg-w" d="M29.5 49h5v8h-5z" /><path class="wg-h" d="M29 51l6 2M29 54l6 2" />
      <circle class="wg-w" cx="32" cy="60" r="3.6" />` as TemplateResult,
  // A living helix.
  simic: () =>
    svg`${[7, 14.5, 25.5, 32, 38.5, 48, 55].map((y) => {
      const x = Math.abs(15 * Math.cos((y / 40) * Math.PI * 2));
      return svg`<path class="wg-l wg-thick" d=${`M${(32 - x).toFixed(1)} ${y}H${(32 + x).toFixed(1)}`} />`;
    })}
      <path class="wg-c wg-case" d=${STRAND(Math.PI)} /><path class="wg-l wg-strand" d=${STRAND(Math.PI)} />
      <path class="wg-c wg-case" d=${STRAND(0)} /><path class="wg-l wg-strand" d=${STRAND(0)} />
      <circle class="wg-w" cx="8" cy="20" r="3.4" /><circle class="wg-w" cx="56" cy="42" r="3.4" /><circle class="wg-w" cx="9" cy="44" r="2" /><circle class="wg-w" cx="55" cy="21" r="2" />` as TemplateResult,
  // A stone gate split down the middle, its bars torn open.
  gateless: () =>
    svg`<path class="wg-w" d="M4 63V30Q5 6 30 3l-4 8 5 5-3 4Q16 20 16 33v30z" />
      <path class="wg-w" transform="rotate(7 60 63)" d="M60 63V30Q59 6 37 3l-5 9 5 4-2 4q13 0 13 13v30z" />
      <path class="wg-c" d="M4 53h12M4 43h12M5 32l11 1M8 20l10 5M17 9l6 9" />
      <path class="wg-c" transform="rotate(7 60 63)" d="M60 53H48M60 43H48M59 32l-11 1M56 20l-10 5M47 9l-6 9" />
      <path class="wg-l wg-thick" d="M22 63V28M29 63V45l4-6M37 63l1-12-5-8M44 63V48" />` as TemplateResult,
};
