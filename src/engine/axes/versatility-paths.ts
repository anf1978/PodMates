// Versatility's win-path inputs (change 076): which separate ways to win a deck really has.
//
// The Win Condition panel lists every plan it detects, and the same cards can feed several of
// them: a pinger Equipment counts toward "burn" and "Voltron", Thassa's Oracle is both an
// alternate win and a combo piece, and four Spellbook lines built on one Sensei's Divining Top are
// four "combos". Versatility asks how many *different* ways a deck can win, so here:
//   - a card counts toward one win path only (combo pieces first, then the panel's order);
//   - an alternate win counts as half a path (a lone "win the game" card is usually a long shot,
//     and the strong ones are combo pieces, already credited as combos);
//   - combos that share a card other than the commander are one engine: the group counts its
//     best combo, and each further group counts a little less;
//   - a plan's credit is a slope, not a step: it starts at half the panel's card count and is full
//     at that count, so one card more or less moves the score a little, never a whole path.
import type { DeckAnalysis } from "../analyze-tallies.ts";

export type WinPathInput = Pick<
  DeckAnalysis,
  "altWinCards" | "winPathCards" | "detectedComboDetails" | "commanderNames"
>;

/** The non-combo paths and the card counts that make them a plan, as in `detectWinCondition`. */
const PATH_RULES: readonly { key: keyof DeckAnalysis["winPathCards"]; min: number }[] = [
  { key: "millOpponent", min: 4 },
  { key: "infect", min: 3 },
  { key: "burnFace", min: 6 },
  { key: "voltron", min: 8 },
  { key: "drain", min: 6 },
  { key: "extraTurn", min: 3 },
];

/** A plan earns nothing below this share of its card count and full credit at the count. */
export const PATH_RAMP_START = 0.5;

/** The share of a full path that `count` cards earn on a plan that needs `min`. */
export function pathWeight(count: number, min: number): number {
  const start = min * PATH_RAMP_START;
  return Math.max(0, Math.min(1, (count - start) / (min - start)));
}

/** An alternate win is half a path. */
export const ALT_WIN_PATH_WEIGHT = 0.5;
/** Each further combo group counts this much of the one before. */
export const COMBO_GROUP_DECAY = 0.6;

export interface VersatilityWinPath {
  key: "altWin" | keyof DeckAnalysis["winPathCards"];
  weight: number;
  cards: string[];
}

/** The deck's separate non-combo win paths (whole or partial), each card credited to one path at most. */
export function versatilityWinPaths(agg: WinPathInput): VersatilityWinPath[] {
  const claimed = new Set(agg.detectedComboDetails.flatMap((combo) => combo.matchedNames));
  const paths: VersatilityWinPath[] = [];
  const claim = (path: VersatilityWinPath) => {
    paths.push(path);
    for (const name of path.cards) claimed.add(name);
  };

  const alt = agg.altWinCards.filter((name) => !claimed.has(name));
  if (alt.length) claim({ key: "altWin", weight: ALT_WIN_PATH_WEIGHT, cards: alt });

  // Burn comes before drain, so drain's cascade from burn-to-face cards is already claimed.
  for (const rule of PATH_RULES) {
    const cards = agg.winPathCards[rule.key].filter((name) => !claimed.has(name));
    const weight = pathWeight(cards.length, rule.min);
    if (weight > 0) claim({ key: rule.key, weight, cards });
  }
  return paths;
}

/** How many non-combo paths Versatility credits. A deck with no combo that wins by itself always
 * has one: it can attack (the panel's "combat damage" fallback). A line that only warps the game
 * (infinite mana with nothing to spend it on) does not take that path away (098). */
export function versatilityPathCount(agg: WinPathInput): number {
  const total = versatilityWinPaths(agg).reduce((sum, path) => sum + path.weight, 0);
  return agg.detectedComboDetails.some((combo) => combo.winsAlone) ? total : Math.max(total, 1);
}

/** The best reliability of each combo group, highest first. Combos join a group when they share
 * a card that is not a commander (the commander is always available, so two lines through it are
 * still two lines). */
export function comboGroupReliabilities(agg: WinPathInput): number[] {
  const commanders = new Set(agg.commanderNames);
  const combos = agg.detectedComboDetails;
  const parent = combos.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const ownerOf = new Map<string, number>();
  combos.forEach((combo, i) => {
    for (const name of combo.matchedNames) {
      if (commanders.has(name)) continue;
      const other = ownerOf.get(name);
      if (other === undefined) ownerOf.set(name, i);
      else parent[find(i)] = find(other);
    }
  });
  const best = new Map<number, number>();
  combos.forEach((combo, i) => {
    const root = find(i);
    best.set(root, Math.max(best.get(root) ?? 0, combo.reliability || 1));
  });
  return [...best.values()].sort((a, b) => b - a);
}

/** Combo credit: groups' reliabilities with each further group decayed, before the axis weight. */
export function comboGroupCredit(agg: WinPathInput): number {
  return comboGroupReliabilities(agg).reduce(
    (sum, reliability, i) => sum + reliability * COMBO_GROUP_DECAY ** i,
    0,
  );
}
