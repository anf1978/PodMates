// War of the Guilds finale scenes: a place for each guild to win in, drawn behind the words. What moves in them is
// in finale-scenes.css. The field is 400 × 640 and is cropped from the top, so the ground is always in view.
import { svg, type TemplateResult } from "../../ui/html";
import type { GuildId } from "../../data/guilds/guilds";

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
/** The same uneven spread every time, so a scene looks placed by hand and never jumps on a redraw. */
const uneven = (i: number, size: number): number => ((i * 7919 + 131) % 997) % size;
const fade = (id: string, stops: readonly (readonly [number, string, number?])[]): TemplateResult =>
  svg`<linearGradient id=${id} x1="0" y1="0" x2="0" y2="1">${stops.map(
    ([at, colour, alpha]) =>
      svg`<stop offset=${at} stop-color=${colour} stop-opacity=${alpha ?? 1} />`,
  )}</linearGradient>` as TemplateResult;
const glow = (id: string, colour: string, alpha = 1): TemplateResult =>
  svg`<radialGradient id=${id}><stop offset="0" stop-color=${colour} stop-opacity=${alpha} /><stop offset="1" stop-color=${colour} stop-opacity="0" /></radialGradient>` as TemplateResult;
const round = (id: string, dark: string, light: string): TemplateResult =>
  svg`<linearGradient id=${id}><stop offset="0" stop-color=${dark} /><stop offset=".3" stop-color=${light} /><stop offset="1" stop-color=${dark} /></linearGradient>` as TemplateResult;
const sky = (id: string): TemplateResult =>
  svg`<rect width="400" height="640" fill=${`url(#${id})`} />` as TemplateResult;
const rays = (n: number, y: number, length: number, className: string): TemplateResult =>
  svg`<g class=${className} style=${`transform-origin:200px ${y}px`}>${range(n).map(
    (i) =>
      svg`<path d=${`M200 ${y}l-16 ${-length}h32z`} transform=${`rotate(${(i * 360) / n} 200 ${y})`} />`,
  )}</g>` as TemplateResult;

const SCENES: Readonly<Record<GuildId, () => TemplateResult>> = {
  // The high court at dawn.
  azorius: () =>
    svg`<defs>${fade("wgs-a", [
      [0, "#16305c"],
      [0.55, "#5d86b8"],
      [1, "#f0dcae"],
    ])}${round("wgs-b", "#6d7688", "#f4efe2")}${glow("wgs-c", "#fff4cf")}</defs>${sky("wgs-a")}
    ${rays(16, 120, 560, "wgs-spin wgs-rays")}<circle cx="200" cy="120" r="150" fill="url(#wgs-c)" />
    ${[0, 58, 304, 362].map((x, i) => {
      const w = i % 3 ? 38 : 48;
      return svg`<g transform=${`translate(${x - (i % 3 ? 0 : 5)})`}><rect y="60" width=${w} height="520" fill="url(#wgs-b)" />
        ${range(4).map((f) => svg`<path d=${`M${((f + 1) * w) / 5} 84v476`} stroke="#4a5367" stroke-opacity=".5" stroke-width="2.5" />`)}
        <path d=${`M-7 38h${w + 14}v12l-7 12H0l-7-12zM-7 580h${w + 14}v-14H-7z`} fill="#e9e2d0" /></g>`;
    })}
    <path d="M0 0h400v40H0z" fill="#d9d5cb" /><path d="M0 40h400v5H0z" fill="#5d6780" />
    ${range(4).map((i) => svg`<path d=${`M0 ${576 + i * 16}h400v16H0z`} fill=${["#e6dfcd", "#c4bfb2", "#9d9c9a", "#74778a"][i]!} />`)}` as TemplateResult,

  // One lamp, one alley, and a great many windows.
  dimir: () =>
    svg`<defs>${fade("wgs-a", [
      [0, "#04050c"],
      [0.6, "#131630"],
      [1, "#23264a"],
    ])}${fade("wgs-b", [
      [0, "#cfe0ff", 0.55],
      [1, "#8fa3e8", 0],
    ])}${glow("wgs-c", "#e6efff")}</defs>${sky("wgs-a")}
    <path d="M150 640V150l50-46 50 46v490z" fill="#2c3158" /><path d="M176 640V330q24-34 48 0v310z" fill="#4a5288" opacity=".6" />
    <path d="M0 0h120l28 120v520H0zM400 0H280l-28 120v520h148z" fill="#0b0d1c" />
    <path d="M0 0h84l24 150v490H0zM400 0h-84l-24 150v490h108z" fill="#060711" />
    ${range(14).map((i) => svg`<path class="wgs-blink" style=${`--d:${uneven(i, 60) / 10}s`} d=${`M${(i % 2 ? 318 : 14) + uneven(i, 46)} ${70 + i * 33}q7-7 14 0-7 7-14 0z`} />`)}
    <path class="wgs-flicker" d="M286 196 150 640h240z" fill="url(#wgs-b)" />
    <path d="M330 640V190q0-26-26-26h-18v8" fill="none" stroke="#000" stroke-width="7" /><path d="M272 172h28l-5 26h-18z" fill="#000" />
    <circle class="wgs-flicker" cx="286" cy="194" r="58" fill="url(#wgs-c)" />
    <path d="M0 612q60-14 130-4t150-2 120 4v30H0z" fill="#03040a" />` as TemplateResult,

  // Curtain up: footlights, and the front row has horns.
  rakdos: () =>
    svg`<defs>${fade("wgs-a", [
      [0, "#2a0608", 0.95],
      [1, "#7c1518", 0.9],
    ])}${fade("wgs-b", [
      [0, "#fff0a8"],
      [0.5, "#ff9a2e"],
      [1, "#c2210f"],
    ])}</defs>
    <path d="M0 0h400v52q-25 34-50 0-25 34-50 0-25 34-50 0-25 34-50 0-25 34-50 0-25 34-50 0-25 34-50 0Q25 86 0 52z" fill="url(#wgs-a)" stroke="#e0ab45" stroke-width="4" />
    <path d="M0 40q64 120 12 330 30 120 0 270H0zM400 40q-64 120-12 330-30 120 0 270h12z" fill="#5c0f12" /><path d="M0 40q36 130 4 330M400 40q-36 130-4 330" stroke="#a3292b" stroke-width="5" fill="none" />
    ${range(9).map((i) => svg`<path class="wgs-flame" style=${`--d:${uneven(i, 10) / 14}s;transform-origin:${22 + i * 45}px 590px`} d=${`M${22 + i * 45} 540q20 26 11 42-6 10-11 10t-11-10q-9-16 11-42z`} fill="url(#wgs-b)" />`)}
    ${range(8).map((i) => svg`<g class="wgs-cheer" style=${`--d:${uneven(i, 9) / 10}s`}><path fill="#0a0304" d=${`M${i * 54 - 10} 640v-22q4-22 24-22 20 0 24 22v22zM${i * 54 + 1} 604l-5-20 13 13zM${i * 54 + 27} 604l5-20-13 13z`} /><path d=${`M${i * 54 + 38} 640l6-54`} stroke="#0a0304" stroke-width="7" stroke-linecap="round" /></g>`)}` as TemplateResult,

  // The district, afterwards.
  gruul: () =>
    svg`<defs>${fade("wgs-a", [
      [0, "#2b0f0a"],
      [0.5, "#8c3716"],
      [1, "#f09a3e"],
    ])}${glow("wgs-c", "#ffd98a")}</defs>${sky("wgs-a")}<circle cx="292" cy="372" r="150" fill="url(#wgs-c)" />
    <path d="M0 640V330l26-22v40l22-30 8 60 30-104 20 10 8 90 24-20v60l40 30 10-96 24-34 10 70 26-20 12 74 30-130 22 8 8 60 30-40v70l28-30 22 20v244z" fill="#5a2412" />
    <path d="M0 640V440l34-40 12 44 26-12 18-90 26 16-8 92 60 36 34-20 24 30 40-10 8-110 32-20 10 120 34 14 20-40 30 24v166z" fill="#2f110a" />
    <path d="M0 560l70-20 60 14 50-18 70 16 60-22 90 18v92H0z" fill="#160805" />
    <g class="wgs-crack" fill="none" stroke-linejoin="bevel"><path d="M200 640l-14-34 22-16-12-24 18-24M186 606l-60-14-26 10-44-24M208 590l52-6 20-20 60 8 28-18M126 592l-8 48M280 564l16 76" /></g>
    <path d="M84 556V330M84 330q-26 8-34 30M84 330q26 4 36 26" stroke="#160805" stroke-width="9" fill="none" /><path d="M84 344q42 12 70-8v64q-34 14-70 0z" fill="#c4481d" class="wgs-wave" style="transform-origin:84px 370px" />` as TemplateResult,

  // Under the great tree.
  selesnya: () =>
    svg`<defs>${fade("wgs-a", [
      [0, "#e8f0b4"],
      [0.5, "#7fae62"],
      [1, "#1f4324"],
    ])}${fade("wgs-b", [
      [0, "#fffbd2", 0.75],
      [1, "#fffbd2", 0],
    ])}${round("wgs-c", "#2a1a0d", "#7a5733")}</defs>${sky("wgs-a")}
    ${range(5).map((i) => svg`<path class="wgs-beam" style=${`--d:${i * 0.9}s`} d=${`M${60 + i * 66} -20l${-70 + i * 6} 660h${64 + uneven(i, 40)}L${92 + i * 66} -20z`} fill="url(#wgs-b)" />`)}
    <path d="M160 640q26-90 18-250-6-90-78-150l10-12q60 38 84 92 0-90-22-150l14-6q26 60 30 142 26-64 92-96l8 12q-78 60-86 170-6 160 28 248z" fill="url(#wgs-c)" />
    <path d="M182 600q10-110 4-230M214 610q-14-110-8-250" stroke="#1d1008" stroke-opacity=".6" stroke-width="4" fill="none" />
    ${range(34).map((i) => {
      const [x, y] = [uneven(i, 440) - 20, uneven(i * 3 + 1, 170) - 10];
      return svg`<ellipse cx=${x} cy=${y} rx=${34 + uneven(i, 26)} ry=${22 + uneven(i, 14)} fill=${["#2c5a2b", "#3f7a37", "#5c9a48", "#83b85c"][i % 4]!} opacity=".92" />`;
    })}
    <path d="M0 596q90-34 200-12t200-8v64H0z" fill="#173619" />
    ${range(44).map((i) => svg`<path class="wgs-sway" style=${`--d:${uneven(i, 30) / 10}s;transform-origin:${i * 9.3}px 640px`} d=${`M${i * 9.3} 640q${uneven(i, 9) - 4}-30 ${uneven(i, 14) - 7}-${46 + uneven(i, 26)}q4 30 5 ${46 + uneven(i, 26)}z`} fill=${i % 3 ? "#2f6a2b" : "#6fa348"} />`)}` as TemplateResult,

  // The cathedral of deals.
  orzhov: () =>
    svg`<defs>${fade("wgs-a", [
      [0, "#0d0b10"],
      [1, "#2a2320"],
    ])}${glow("wgs-c", "#ffd888", 0.9)}${round("wgs-b", "#c9bfa6", "#fffbea")}</defs>${sky("wgs-a")}
    <circle cx="200" cy="150" r="190" fill="url(#wgs-c)" opacity=".5" />
    <g class="wgs-glass">${range(12).map((i) => svg`<g transform=${`rotate(${i * 30} 200 150)`}><path d="M200 144q-22-42-17-66 17-12 34 0 5 24-17 66z" fill=${["#e8c14a", "#6e2f73", "#f3ead2", "#8c1f2e"][i % 4]!} /><circle cx="200" cy="48" r="15" fill=${["#b88a22", "#f3ead2", "#4b2a63"][i % 3]!} /></g>`)}</g>
    <circle cx="200" cy="150" r="122" fill="none" stroke="#050406" stroke-width="10" /><circle cx="200" cy="150" r="80" fill="none" stroke="#050406" stroke-width="4" /><circle cx="200" cy="150" r="17" fill="#ffe9a8" stroke="#050406" stroke-width="5" />
    <path class="wgs-beam" d="M120 220 20 640h360L280 220z" fill="url(#wgs-c)" opacity=".5" />
    <path d="M0 640V120Q10 40 66 0H0zM400 640V120Q390 40 334 0h66z" fill="#070508" /><path d="M34 640V150Q40 60 84 0M366 640V150Q360 60 316 0" stroke="#4a4038" stroke-width="6" fill="none" />
    ${range(8).map((i) => {
      const [x, y] = [24 + i * 50, 548 + (i % 3) * 22 - (i === 0 || i === 7 ? 40 : 0)];
      return svg`<circle class="wgs-flicker" style=${`--d:${i * 0.37}s`} cx=${x} cy=${y - 12} r="34" fill="url(#wgs-c)" /><rect x=${x - 8} y=${y} width="16" height=${640 - y} fill="url(#wgs-b)" /><path d=${`M${x - 8} ${y}h16v14q-3 8-5 0t-6 2-5-4z`} fill="#fffdf2" /><path class="wgs-flame" style=${`--d:${i * 0.2}s;transform-origin:${x}px ${y}px`} d=${`M${x} ${y - 24}q9 13 0 23-9-10 0-23z`} fill="#fff0b0" />`;
    })}` as TemplateResult,

  // The laboratory, during.
  izzet: () =>
    svg`<defs>${fade("wgs-a", [
      [0, "#0a1d3a"],
      [1, "#1b4f86"],
    ])}${round("wgs-b", "#4a2412", "#e8a067")}${glow("wgs-c", "#bfe4ff")}
    <pattern id="wgs-d" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0v25" fill="none" stroke="#9cc9f2" stroke-opacity=".22" /></pattern></defs>${sky("wgs-a")}<rect width="400" height="640" fill="url(#wgs-d)" />
    ${(
      [
        [70, 300, 84, 14],
        [342, 236, 62, 10],
        [330, 392, 92, 16],
      ] as const
    ).map(
      ([x, y, r, n], g) =>
        svg`<g class=${g === 1 ? "wgs-spin" : "wgs-spin wgs-back"} style=${`transform-origin:${x}px ${y}px`} fill="none" stroke="#c9e4fb" stroke-opacity=".5" stroke-width="2.500"><circle cx=${x} cy=${y} r=${r} /><circle cx=${x} cy=${y} r=${r * 0.3} />${range(n).map((i) => svg`<path d=${`M${x - 7} ${y - r}l3-13h8l3 13`} transform=${`rotate(${(i * 360) / n} ${x} ${y})`} />`)}${range(5).map((i) => svg`<path d=${`M${x} ${y - r * 0.3}V${y - r}`} transform=${`rotate(${i * 72} ${x} ${y})`} />`)}</g>`,
    )}
    ${[54, 346].map((x) => svg`<circle class="wgs-flash" cx=${x} cy="452" r="110" fill="url(#wgs-c)" /><path d=${`M${x - 34} 640l10-150h48l10 150z`} fill="url(#wgs-b)" />${range(8).map((i) => svg`<path d=${`M${x - 26 - i} ${504 + i * 17}h${52 + i * 2}`} stroke="#6d3a1c" stroke-width="6" />`)}<ellipse cx=${x} cy="478" rx="42" ry="17" fill="#d98b52" /><ellipse cx=${x - 8} cy="472" rx="24" ry="6" fill="#ffe0bd" />`)}
    ${["M84 470l40-40 26 34 44-58 30 46 40-40 52 58", "M88 480l50 26 20-40 48 46 34-50 30 38 48-20", "M60 456l-20-80 46-40-26-90 50-60"].map((d, i) => svg`<path class="wgs-bolt" style=${`--d:${i * 0.7}s`} d=${d} />`)}
    <path d="M0 616h400v24H0z" fill="#07162c" />` as TemplateResult,

  // Beneath, where it's warm.
  golgari: () =>
    svg`<defs>${fade("wgs-a", [
      [0, "#080a05"],
      [0.6, "#1d2613"],
      [1, "#36421c"],
    ])}${glow("wgs-c", "#c9f08a", 0.75)}${fade("wgs-b", [
      [0, "#a8c46a"],
      [1, "#3f3048"],
    ])}${round("wgs-d", "#5b5a3c", "#efe9c8")}</defs>${sky("wgs-a")}
    <path d="M0 0h400v44q-20 60-34 6-14 130-30 14-22 80-40 0-14 150-32 6-24 60-44-4-20 120-40 4-22 70-42-4-16 170-36 6-22 90-40-6-20 100-34 4L0 190z" fill="#0b0904" />
    <path d="M0 640V500q60-50 110-16t100 26 110-30 80 6v154z" fill="#141a0b" />
    ${(
      [
        [64, 596, 1.5],
        [330, 604, 1.75],
        [196, 628, 0.95],
        [130, 630, 0.7],
        [262, 634, 0.8],
        [20, 632, 0.75],
        [386, 628, 0.8],
      ] as const
    ).map(
      ([x, y, s], i) =>
        svg`<g transform=${`translate(${x} ${y}) scale(${s})`}><g class="wgs-grow" style=${`--d:${i * 0.28}s`}><circle class="wgs-flicker" style=${`--d:${i * 0.5}s`} cy="-62" r="80" fill="url(#wgs-c)" /><path d="M-9-66q2 40-7 76h32q-9-36-7-76z" fill="url(#wgs-d)" /><path d="M-40-62q40 16 80 0-14 15-40 15t-40-15z" fill="#e8f0bd" /><path d="M-48-66q2-50 48-52 46 2 48 52-48 13-96 0z" fill="url(#wgs-b)" /><path d="M-36-78q4-26 26-32" stroke="#e9f7b8" stroke-opacity=".6" stroke-width="4" fill="none" stroke-linecap="round" /><g fill="#eef5cf"><ellipse cx="-18" cy="-86" rx="7" ry="5" /><ellipse cx="8" cy="-98" rx="6" ry="4" /><ellipse cx="25" cy="-80" rx="7" ry="5" /><ellipse cx="2" cy="-74" rx="5" ry="3" /></g></g></g>`,
    )}
    <path d="M0 626q50-14 100-2t100-4 100 6 100-6v20H0z" fill="#0a0d05" />` as TemplateResult,

  // Sunrise over the parade ground.
  boros: () =>
    svg`<defs>${fade("wgs-a", [
      [0, "#5c1420"],
      [0.5, "#d2532f"],
      [1, "#ffd885"],
    ])}${glow("wgs-c", "#fff6cf")}${fade("wgs-b", [
      [0, "#e2432e"],
      [1, "#7c1420"],
    ])}</defs>${sky("wgs-a")}
    ${rays(18, 500, 640, "wgs-spin wgs-rays")}<circle cx="200" cy="500" r="230" fill="url(#wgs-c)" /><circle cx="200" cy="500" r="78" fill="#fff8dc" />
    <path d="M0 640V486h26v-30h16v30h30v-54l16-20 16 20v54h34v24h124v-24h34v-54l16-20 16 20v54h30v-30h16v30h26v154z" fill="#6b2020" />
    ${range(27).map((i) => svg`<path d=${`M${i * 15.4} 640V${540 + uneven(i, 26)}l3-14 3 14V640z`} fill="#2a0b10" /><circle cx=${i * 15.4 + 7} cy=${604 + (i % 2) * 7} r="8" fill="#2a0b10" />`)}
    <path d="M0 612h400v28H0z" fill="#2a0b10" />
    ${[34, 366].map((x, i) => svg`<path d=${`M${x} 640V96`} stroke="#4a1a10" stroke-width="8" /><path d=${`M${x - 7} 98l7-24 7 24z`} fill="#ffe7a0" /><g class="wgs-wave" style=${`--d:${i * 0.6}s;transform-origin:${x}px 108px`}><path d=${`M${x - 32} 112h64v216l-32-30-32 30z`} fill="url(#wgs-b)" stroke="#ffd27a" stroke-width="4" /><path d=${`M${x} 150l6 30 22-12-14 22 20 8-20 8 14 22-22-12-6 30-6-30-22 12 14-22-20-8 20-8-14-22 22 12z`} fill="#ffe7a0" /></g>`)}` as TemplateResult,

  // The growth tank.
  simic: () =>
    svg`<defs>${fade("wgs-a", [
      [0, "#a6f2e0"],
      [0.35, "#2b9c93"],
      [1, "#07323f"],
    ])}${fade("wgs-b", [
      [0, "#eafff8", 0.7],
      [1, "#eafff8", 0],
    ])}${glow("wgs-c", "#c5fff0", 0.95)}</defs>${sky("wgs-a")}
    ${range(6).map((i) => svg`<path class="wgs-beam" style=${`--d:${i * 0.6}s`} d=${`M${20 + i * 66} 0l${-40 + i * 10} 560h${30 + uneven(i, 30)}L${46 + i * 66} 0z`} fill="url(#wgs-b)" />`)}
    ${(
      [
        [66, 190, 1],
        [338, 128, 0.75],
        [332, 366, 1.2],
        [52, 420, 0.7],
      ] as const
    ).map(
      ([x, y, s], i) =>
        svg`<g transform=${`translate(${x} ${y}) scale(${s})`}><g class="wgs-bob" style=${`--d:${i * 0.9}s`}>${range(6).map((t) => svg`<path d=${`M${-25 + t * 10} 12q${t % 2 ? 12 : -12} 28 0 52t${t % 2 ? -5 : 5} ${36 + uneven(t, 24)}`} stroke="#d8fff4" stroke-opacity=".7" stroke-width="3" fill="none" />`)}<circle r="46" fill="url(#wgs-c)" opacity=".7" /><path d="M-36 14Q-36-32 0-34T36 14q-9 9-18 0-9 9-18 0-9 9-18 0-9 9-18 0z" fill="#bff5e6" fill-opacity=".72" stroke="#f0fffb" stroke-width="2" /><path d="M-24-4q5-18 19-21" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" /></g></g>`,
    )}
    ${range(15).map((i) => {
      const x = i < 8 ? i * 14 : 286 + (i - 7) * 14;
      const h = 90 + uneven(i, 130);
      return svg`<path class="wgs-sway" style=${`--d:${i * 0.3}s;transform-origin:${x}px 640px`} d=${`M${x} 640q-22-${h / 3} 0-${h * 0.6}t0-${h * 0.4}q14 ${h * 0.2} 4 ${h * 0.45}t8 ${h * 0.55}z`} fill=${["#0d5a4c", "#177a5c", "#3aa06b"][i % 3]!} />`;
    })}
    <path d="M0 616q80-20 180-4t220-6v34H0z" fill="#062430" /><path d="M10 0v640M390 0v640" stroke="#eafff8" stroke-opacity=".3" stroke-width="7" />` as TemplateResult,

  // The gates, opening for the last time.
  gateless: () =>
    svg`<defs>${fade("wgs-a", [
      [0, "#8fb0c9"],
      [0.55, "#f3dcae"],
      [1, "#c98f55"],
    ])}${glow("wgs-c", "#fff8df")}${round("wgs-b", "#1d1b1a", "#6d665d")}</defs>${sky("wgs-a")}
    <circle cx="200" cy="350" r="210" fill="url(#wgs-c)" /><path d="M0 430q70-40 130-14t140-10 130 14v220H0z" fill="#8a7350" /><path d="M186 432h26q40 90 130 208H40Q160 520 186 432z" fill="#e3c792" />
    <path d="M206 432h3q14 40 44 90M197 432q-10 40-44 100" stroke="#a5814e" stroke-width="3" fill="none" />
    ${[0, 1].map(
      (side) =>
        svg`<g transform=${side ? "matrix(-1 0 0 1 400 0)" : ""}><g class="wgs-gate"><path d="M44 110 200 60v580H44z" fill="#1a1716" fill-opacity=".25" />${range(6).map((i) => svg`<path d=${`M${54 + i * 27} ${108 - i * 8.7}V640`} stroke="url(#wgs-b)" stroke-width="11" /><path d=${`M${54 + i * 27} ${84 - i * 8.7}l9 28h-18z`} fill="#4a443e" />`)}<path d="M44 190l156-28M44 420l156 6M44 590l156 22" stroke="#2a2624" stroke-width="13" /><circle cx="122" cy="300" r="34" fill="none" stroke="#2a2624" stroke-width="10" /></g></g>
        <g transform=${side ? "matrix(-1 0 0 1 400 0)" : ""}><path d="M0 640V60h52v580z" fill="#6a6259" />${range(13).map((i) => svg`<path d=${`M0 ${60 + i * 46}h52M${i % 2 ? 18 : 34} ${60 + i * 46}v46`} stroke="#2f2a26" stroke-width="3" />`)}<path d="M-6 38h66v22H-6zM6 18h40v20H6z" fill="#857b70" /></g>`,
    )}` as TemplateResult,
};

export const scene = (guild: GuildId): TemplateResult =>
  svg`<svg class="wg-scene" viewBox="0 0 400 640" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${SCENES[guild]()}</svg>` as TemplateResult;
