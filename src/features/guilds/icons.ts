// The icons on a turn's buttons. They stay the same for every guild, whatever words it puts beside them.
import { svg, type TemplateResult } from "../../ui/html";

export type ActIcon = "done" | "keep" | "swap" | "fail";

const PATHS: Readonly<Record<ActIcon, string>> = {
  done: "M4 13l5 5L20 6",
  // An hourglass: it waits.
  keep: "M6 3h12M6 21h12M7.5 3c0 5 4.5 6 4.5 9s-4.5 4-4.5 9M16.5 3c0 5-4.5 6-4.5 9s4.5 4 4.5 9M10 18h4",
  // Two arrows that trade places.
  swap: "M4 8h15l-4-4M20 16H5l4 4",
  fail: "M6 6l12 12M18 6L6 18",
};

export const actIcon = (name: ActIcon): TemplateResult =>
  svg`<svg class=${`wg-act wg-act-${name}`} viewBox="0 0 24 24" aria-hidden="true"><path d=${PATHS[name]} /></svg>` as TemplateResult;
