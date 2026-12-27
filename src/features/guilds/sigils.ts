// War of the Guilds sigils: our own simple emblems (not Wizards' guild symbols), one per guild, drawn in the
// current text colour. Used on the wax seals, the table and the finale.
import { svg, type TemplateResult } from "../../ui/html";
import type { GuildId } from "../../data/guilds/guilds";

const SHAPES: Readonly<Record<GuildId, TemplateResult>> = {
  // Scales.
  azorius: svg`<path d="M12 3v17M7 20h10M4 7h16M4 7l-3 7h6zM20 7l-3 7h6z" />`,
  // A keyhole.
  dimir: svg`<path d="M12 2a9 10 0 0 1 9 10 9 10 0 0 1-18 0 9 10 0 0 1 9-10zM12 8a2.6 2.6 0 0 1 1.4 4.8L14.6 17H9.4l1.2-4.2A2.6 2.6 0 0 1 12 8z" />`,
  // A jester's cap.
  rakdos: svg`<path d="M5 18c0-6-3-7-3-10 3 0 5 1 6 4 1-5 2-7 4-9 2 2 3 4 4 9 1-3 3-4 6-4 0 3-3 4-3 10zM5 21h14" /><circle cx="2" cy="7" r="1" /><circle cx="12" cy="2" r="1" /><circle cx="22" cy="7" r="1" />`,
  // Crossed clubs.
  gruul: svg`<path d="M4 21 15 9M20 21 9 9M15 9c0-3 2-6 5-6 2 2 1 6-2 8zM9 9c0-3-2-6-5-6-2 2-1 6 2 8z" />`,
  // Two leaves on a stem.
  selesnya: svg`<path d="M12 22V9M12 14c-6 0-9-3-9-9 6 0 9 3 9 9zM12 11c0-5 3-8 9-8 0 6-3 9-9 8z" />`,
  // A stack of coins.
  orzhov: svg`<ellipse cx="12" cy="6" rx="8" ry="3" /><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />`,
  // A flask with a spark in it.
  izzet: svg`<path d="M9 2h6M10 2v7L4 19c-1 2 0 3 2 3h12c2 0 3-1 2-3L14 9V2M13 11l-3 5h4l-3 4" />`,
  // A mushroom.
  golgari: svg`<path d="M2 12C2 6 6 3 12 3s10 3 10 9zM9 12c0 4-1 6-2 9h10c-1-3-2-5-2-9" /><circle cx="8" cy="8" r="1" /><circle cx="14" cy="6.5" r="1" /><circle cx="17" cy="9.5" r="1" />`,
  // A winged sword.
  boros: svg`<path d="M12 2v16M9 18h6M12 18v4M10 8C6 8 3 6 1 3c0 6 3 10 9 10M14 8c4 0 7-2 9-5 0 6-3 10-9 10" />`,
  // A double helix.
  simic: svg`<path d="M7 2c0 7 10 6 10 13 0 3-2 5-3 7M17 2c0 7-10 6-10 13 0 3 2 5 3 7M8 5h8M9 9h6M8 15h8M9 19h6" />`,
  // A broken gate.
  gateless: svg`<path d="M4 22V10c0-5 3-8 8-8s8 3 8 8v12M9 22V9M15 22v-6M15 12V9M4 14h5M15 18h5" />`,
};

export const sigil = (guild: GuildId): TemplateResult =>
  svg`<svg class="wg-sigil" viewBox="0 0 24 24" aria-hidden="true">${SHAPES[guild]}</svg>` as TemplateResult;

/** The mark of every Boon, whichever guild gives it: a cut gem. */
export const boonGem = (): TemplateResult =>
  svg`<svg class="wg-sigil wg-gem" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10l5 6-10 13L2 9zM2 9h20M7 3l5 6 5-6M8 9l4 13 4-13" /></svg>` as TemplateResult;
