// Monte Carlo opening hands: many seeded goldfish games of the first six turns, summarised as rates and
// percentiles. Pure and deterministic: every deck uses the same fixed seed over its library sorted by
// name ("common random numbers"), so a deck always gets the same numbers and a one-card edit changes only
// the games that card takes part in, not the whole random stream. See cards.ts (the card model), mulligan.ts (the standard keep rule) and game.ts (how a turn
// is played).
import type { DeckEntry } from "../types.ts";
import { buildSimDeck } from "./cards.ts";
import { playGame, TURNS } from "./game.ts";
import type { GameResult } from "./game.ts";
import { hashSeed, makeRng } from "./rng.ts";

export { isKeepable } from "./mulligan.ts";
export { parseCost, entersTapped, buildSimDeck } from "./cards.ts";
export type { SimCard } from "./cards.ts";
export { TURNS } from "./game.ts";

/** Games per deck: about ±1.3 percentage points on a rate; every deck shares the random stream. */
export const OPENING_HAND_GAMES = 1000;

export interface Spread {
  p25: number;
  median: number;
  p75: number;
  mean: number;
}

export interface OpeningHandStats {
  games: number;
  /** Share of games that kept the first seven cards. */
  keepFirstSeven: number;
  /** Share that went below seven cards (a second, paid mulligan or more). */
  mulliganBelowSeven: number;
  /** Share with a land on each of turns 1-3 (3+ lands in play on turn 3). */
  landDropsByTurn3: number;
  /** Share stuck on two or fewer lands on turn 4. */
  screwTurn4: number;
  /** Share that had seen 8+ lands by turn 6 (13+ cards). */
  flood: number;
  /** Share able to make every colour of the deck by turn 3. */
  colorsByTurn3: number;
  /** Mana the deck could make on turn 4. */
  manaTurn4: Spread;
  /** Mana spent on turns 1-4 together. */
  spentTurns1to4: Spread;
  /** Turn the commander was first cast (TURNS + 1 when not by then). */
  commanderTurn: Spread;
  /** Share casting a commander by turn 4. */
  commanderByTurn4: number;
  /** Share of games where a tutor fetched a land. */
  tutoredLand: number;
  /** Share making less than 3 mana on turn 3 (lands, rocks and dorks together). */
  manaStallTurn3: number;
  /** Share making less than 4 mana on turn 4. */
  manaStallTurn4: number;
  /** Share with a working start: kept seven cards (the free mulligan allowed), 3+ mana on turn 3 and
   * every colour by turn 3. */
  functionalStart: number;
}

function spread(values: number[]): Spread {
  const s = values.slice().sort((a, b) => a - b);
  const at = (q: number) => s[Math.min(s.length - 1, Math.floor(q * s.length))] as number;
  const mean = s.reduce((a, b) => a + b, 0) / Math.max(s.length, 1);
  return { p25: at(0.25), median: at(0.5), p75: at(0.75), mean: Math.round(mean * 100) / 100 };
}

const share = (games: GameResult[], f: (g: GameResult) => boolean) =>
  Math.round((games.filter(f).length / Math.max(games.length, 1)) * 1000) / 1000;

/** The one seed every deck uses. Changing it moves every score slightly: an engine change. */
export const OPENING_HAND_SEED = hashSeed("PodMates opening hands v1");

export function simulateOpeningHands(
  matched: readonly DeckEntry[],
  commanders: readonly string[],
  identity: string,
  games: number = OPENING_HAND_GAMES,
): OpeningHandStats | null {
  const { library, commanders: cmds } = buildSimDeck(matched, commanders, identity);
  if (library.length < 40) return null;
  library.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const rng = makeRng(OPENING_HAND_SEED);
  const deckColors = [...identity].filter((ch) => "WUBRG".includes(ch)).join("");
  const results: GameResult[] = [];
  for (let i = 0; i < games; i++) results.push(playGame(library, cmds, deckColors, rng));
  const sum = (arr: number[], from: number, to: number) =>
    arr.slice(from, to + 1).reduce((a, b) => a + b, 0);
  return {
    games,
    keepFirstSeven: share(results, (g) => g.mulligans === 0),
    mulliganBelowSeven: share(results, (g) => g.mulligans >= 2),
    landDropsByTurn3: share(results, (g) => (g.lands[3] || 0) >= 3),
    screwTurn4: share(results, (g) => (g.lands[4] || 0) <= 2),
    flood: share(results, (g) => g.landsSeen >= 8),
    colorsByTurn3: share(results, (g) => g.colorsTurn > 0 && g.colorsTurn <= 3),
    manaTurn4: spread(results.map((g) => g.mana[4] || 0)),
    spentTurns1to4: spread(results.map((g) => sum(g.spent, 1, 4))),
    commanderTurn: spread(results.map((g) => g.commanderTurn || TURNS + 1)),
    commanderByTurn4: share(results, (g) => g.commanderTurn > 0 && g.commanderTurn <= 4),
    tutoredLand: share(results, (g) => g.tutoredLand),
    manaStallTurn3: share(results, (g) => (g.mana[3] || 0) < 3),
    manaStallTurn4: share(results, (g) => (g.mana[4] || 0) < 4),
    functionalStart: share(
      results,
      (g) => g.mulligans <= 1 && (g.mana[3] || 0) >= 3 && g.colorsTurn > 0 && g.colorsTurn <= 3,
    ),
  };
}
