// How fast a deck reaches its win (129): the matchup simulator plays it WIN_SPEED_GAMES times against an opponent
// at 40 life who does nothing, and notes the turn it wins by combat, damage, poison, commander damage, mill or a
// detected combo. Speed scores it and Commander Reliance (126) compares it with and without the commander. Pure and
// deterministic: one fixed seed over a library sorted by name, as in the opening-hand simulation.
import { hashSeed, makeRng } from "../opening-hand/rng.ts";
import type { MatchCard, MatchDeck } from "./cards.ts";
import { playMatch, ROUNDS } from "./game.ts";
import type { WinMethod } from "./game.ts";
import { NO_POWERS } from "./powers.ts";

export const WIN_SPEED_GAMES = 200;
export const WIN_SPEED_SEED = hashSeed("PodMates commander reliance v1");
/** With more games than this unfinished, the simulator doesn't know how the deck wins, so it says nothing. */
export const MAX_UNFINISHED = 0.25;

export interface WinSpeed {
  games: number;
  /** Average winning turn; a game not won by ROUNDS counts as ROUNDS + 1. */
  turn: number;
  /** Share of games not won by ROUNDS. */
  unfinished: number;
  /** The way most of the wins came. */
  method: WinMethod;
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
  powers: NO_POWERS,
  hasX: false,
};
const IDLE: MatchDeck = {
  name: "Idle opponent",
  library: Array<MatchCard>(99).fill(BLANK_LAND),
  commanders: [],
  combos: [],
  colors: "",
};

/** Null when the deck is too small to play or rarely wins by a plan the simulator can follow. */
export function measureWinSpeed(
  deck: MatchDeck,
  games: number = WIN_SPEED_GAMES,
  keepUnfinished = false,
): WinSpeed | null {
  if (deck.library.length < 40) return null;
  const library = deck.library
    .slice()
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const sorted = { ...deck, library };
  const rng = makeRng(WIN_SPEED_SEED);
  const methods = new Map<WinMethod, number>();
  let total = 0;
  let unfinished = 0;
  for (let i = 0; i < games; i++) {
    const game = playMatch([sorted, IDLE], 0, rng);
    if (game.winner === 0 && game.method && game.method !== "points") {
      total += game.round;
      methods.set(game.method, (methods.get(game.method) || 0) + 1);
    } else {
      total += ROUNDS + 1;
      unfinished++;
    }
  }
  if (!keepUnfinished && unfinished / games > MAX_UNFINISHED) return null;
  const method = [...methods].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "combat";
  return {
    games,
    turn: Math.round((total / games) * 10) / 10,
    unfinished: Math.round((unfinished / games) * 1000) / 1000,
    method,
  };
}
