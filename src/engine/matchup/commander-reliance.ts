// Commander reliance (126): how many turns later the deck wins when its commander never shows up. The matchup
// simulator plays the deck against an opponent who does nothing, once as built and once with the command zone
// empty, and compares the average winning turn. Display only. It counts what that simulator sees of a commander
// (its body, mana and combo lines), not its other abilities; Commander Centrality reads those from the text.
import { hashSeed, makeRng } from "../opening-hand/rng.ts";
import type { MatchCard, MatchDeck } from "./cards.ts";
import { playMatch, ROUNDS } from "./game.ts";

export const RELIANCE_GAMES = 200;
export const RELIANCE_SEED = hashSeed("PodMates commander reliance v1");

export interface CommanderReliance {
  games: number;
  /** Average winning turn with and without the commander; a game not won by ROUNDS counts as ROUNDS + 1. */
  withCommander: number;
  withoutCommander: number;
  /** Turns lost without it (negative: the simulator saw no use for it). */
  turnsLost: number;
  level: "low" | "some" | "high" | "extreme";
}

const BLANK_LAND: MatchCard = {
  name: "Blank land",
  kind: "land",
  generic: 0,
  pips: [],
  produces: "C",
  output: 1,
  tapped: false,
  creature: false,
  tutor: false,
  isCommander: false,
  cost: 0,
  prodMask: 0,
  pipMasks: [],
  power: 0,
  toughness: 0,
  isCreature: false,
  permanent: true,
  evasive: false,
  haste: false,
  role: "none",
  free: false,
};
const IDLE: MatchDeck = {
  name: "Idle opponent",
  library: Array<MatchCard>(99).fill(BLANK_LAND),
  commanders: [],
  combos: [],
  colors: "",
};

function averageWin(deck: MatchDeck, games: number): { turn: number; unfinished: number } {
  const rng = makeRng(RELIANCE_SEED);
  let total = 0;
  let unfinished = 0;
  for (let i = 0; i < games; i++) {
    const game = playMatch([deck, IDLE], 0, rng);
    const won = game.winner === 0 && game.method !== "points";
    total += won ? game.round : ROUNDS + 1;
    if (!won) unfinished++;
  }
  return { turn: total / games, unfinished: unfinished / games };
}

/** Bands against the precons: their median is 0.6 and nine in ten lose 1.2 or less. */
export function relianceLevel(turnsLost: number): CommanderReliance["level"] {
  if (turnsLost < 0.5) return "low";
  if (turnsLost < 1) return "some";
  return turnsLost < 2 ? "high" : "extreme";
}

/** Whether the simulator plays the commander at all: a body, mana or a combo piece. A planeswalker commander
 * would otherwise read as "no difference" only because nothing it does is simulated. */
const isSimulated = (deck: MatchDeck) =>
  deck.commanders.some(
    (c) => c.isCreature || c.kind !== "spell" || deck.combos.some((line) => line.includes(c.name)),
  );

/** Null when there is no commander the simulator plays, the deck is too small, or it cannot win often enough
 * with the simulated plan (mill, for one, is not) to compare. */
export function measureCommanderReliance(
  deck: MatchDeck,
  games: number = RELIANCE_GAMES,
): CommanderReliance | null {
  if (!isSimulated(deck) || deck.library.length < 40) return null;
  const library = deck.library
    .slice()
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const built = averageWin({ ...deck, library }, games);
  if (built.unfinished > 0.25) return null;
  const without = averageWin({ ...deck, library, commanders: [] }, games);
  const round1 = (x: number) => Math.round(x * 10) / 10;
  const turnsLost = round1(without.turn - built.turn);
  return {
    games,
    withCommander: round1(built.turn),
    withoutCommander: round1(without.turn),
    turnsLost,
    level: relianceLevel(turnsLost),
  };
}
