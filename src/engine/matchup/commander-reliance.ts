// Commander reliance (126): how many turns later the deck wins when its commander never shows up. The win-speed
// simulation (win-speed.ts) plays the deck once as built and once with the command zone empty, and compares the
// average winning turn. Display only. It counts the commander's body, mana, combo lines and the abilities
// powers.ts reads (129); Commander Centrality reads the rest from the text.
import type { MatchDeck } from "./cards.ts";
import { measureWinSpeed, WIN_SPEED_GAMES } from "./win-speed.ts";

export const RELIANCE_GAMES = WIN_SPEED_GAMES;

export interface CommanderReliance {
  games: number;
  /** Average winning turn with and without the commander; a game not won by ROUNDS counts as ROUNDS + 1. */
  withCommander: number;
  withoutCommander: number;
  /** Turns lost without it (negative: the simulator saw no use for it). */
  turnsLost: number;
  level: "low" | "some" | "high" | "extreme";
}

/** Bands against the precons: their median is 0.6 and nine in ten lose 1.7 or less (129). */
export function relianceLevel(turnsLost: number): CommanderReliance["level"] {
  if (turnsLost < 0.5) return "low";
  if (turnsLost < 1.2) return "some";
  return turnsLost < 2.2 ? "high" : "extreme";
}

/** Whether the simulator plays the commander at all: a body, mana, something every turn or a combo piece. Some
 * planeswalker commanders would otherwise read as "no difference" only because nothing it does is simulated. */
const isSimulated = (deck: MatchDeck) =>
  deck.commanders.some(
    (c) =>
      c.isCreature ||
      c.kind !== "spell" ||
      Object.values(c.powers.eachTurn).some(Boolean) ||
      deck.combos.some((line) => line.includes(c.name)),
  );

/** Null when there is no commander the simulator plays, the deck is too small, or it cannot win often enough
 * with the simulated plan (mill, for one, is not) to compare. */
export function measureCommanderReliance(
  deck: MatchDeck,
  games: number = RELIANCE_GAMES,
): CommanderReliance | null {
  if (!isSimulated(deck)) return null;
  const built = measureWinSpeed(deck, games);
  if (!built) return null;
  const without = measureWinSpeed({ ...deck, commanders: [] }, games, true);
  if (!without) return null;
  const turnsLost = Math.round((without.turn - built.turn) * 10) / 10;
  return {
    games,
    withCommander: built.turn,
    withoutCommander: without.turn,
    turnsLost,
    level: relianceLevel(turnsLost),
  };
}
