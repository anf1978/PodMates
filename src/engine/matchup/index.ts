// Monte Carlo matchups: two decks play MATCHUP_GAMES heads-up goldfish-with-interaction games (each deck
// goes first in half), summarised as win rates, winning turns and how games were won. Pure and
// deterministic (one fixed seed, libraries sorted by name), like the opening-hand simulator. A model, not
// Magic: see cards.ts, combat.ts and game.ts for exactly what it does and leaves out.
import { hashSeed, makeRng } from "../opening-hand/rng.ts";
import type { MatchDeck } from "./cards.ts";
import { playMatch, ROUNDS } from "./game.ts";
import type { MatchGame, WinMethod } from "./game.ts";

export { buildMatchDeck, winCombos, statOf } from "./cards.ts";
export type { MatchCard, MatchDeck } from "./cards.ts";
export { ROUNDS, STARTING_LIFE } from "./game.ts";
export type { MatchGame, WinMethod } from "./game.ts";

export const MATCHUP_GAMES = 400;
export const MATCHUP_SEED = hashSeed("PodMates matchups v1");

export interface SideSummary {
  name: string;
  /** Share of all games won. */
  winRate: number;
  /** Win rate when going first and when going second. */
  winRateFirst: number;
  winRateSecond: number;
  /** Median round of this deck's wins (0 when it never won). */
  medianWinRound: number;
  /** Share of this deck's wins by each method. */
  methods: Record<WinMethod, number>;
  /** Per game, on average. */
  removal: number;
  wipes: number;
  counters: number;
  comboAttempts: number;
  boardRound6: number;
  /** Median turn the commander was first cast (ROUNDS + 1 when usually never). */
  medianCommanderTurn: number;
  mulligans: number;
}

export interface MatchupResult {
  games: number;
  /** Share of games nobody won within ROUNDS and neither side was clearly ahead. */
  unresolved: number;
  sides: [SideSummary, SideSummary];
}

const round3 = (x: number) => Math.round(x * 1000) / 1000;
const round1 = (x: number) => Math.round(x * 10) / 10;
function median(values: number[]): number {
  if (!values.length) return 0;
  const s = values.slice().sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)] as number;
}

function summarise(games: MatchGame[], i: number, name: string): SideSummary {
  const wins = games.filter((g) => g.winner === i);
  const asFirst = games.filter((g) => g.first === i);
  const asSecond = games.filter((g) => g.first !== i);
  const rate = (list: MatchGame[]) =>
    list.length ? round3(list.filter((g) => g.winner === i).length / list.length) : 0;
  const methodShare = (m: WinMethod) =>
    wins.length ? round3(wins.filter((g) => g.method === m).length / wins.length) : 0;
  const mean = (f: (g: MatchGame) => number) =>
    round1(games.reduce((s, g) => s + f(g), 0) / Math.max(games.length, 1));
  const stats = (g: MatchGame) => g.players[i as 0 | 1];
  return {
    name,
    winRate: rate(games),
    winRateFirst: rate(asFirst),
    winRateSecond: rate(asSecond),
    medianWinRound: median(wins.map((g) => g.round)),
    methods: {
      combat: methodShare("combat"),
      combo: methodShare("combo"),
      burn: methodShare("burn"),
      mill: methodShare("mill"),
      points: methodShare("points"),
    },
    removal: mean((g) => stats(g).removal),
    wipes: mean((g) => stats(g).wipes),
    counters: mean((g) => stats(g).counters),
    comboAttempts: mean((g) => stats(g).comboAttempts),
    boardRound6: mean((g) => stats(g).boardRound6),
    medianCommanderTurn: median(games.map((g) => stats(g).commanderTurn || ROUNDS + 1)),
    mulligans: mean((g) => stats(g).mulligans),
  };
}

const byName = (a: { name: string }, b: { name: string }) =>
  a.name < b.name ? -1 : a.name > b.name ? 1 : 0;

/** A matchup played a few games at a time, so a page can show progress between steps. The games and
 * their order are exactly those of simulateMatchup. */
export interface MatchupRun {
  readonly total: number;
  /** Games played so far. */
  readonly played: number;
  /** Plays up to `count` more games. */
  step(count: number): void;
  /** The summary once every game is played, else null. */
  result(): MatchupResult | null;
}

/** Starts a matchup of `games` games (rounded up to an even number so each deck starts half), or
 * null when a deck is too small to play. */
export function createMatchupRun(
  a: MatchDeck,
  b: MatchDeck,
  games: number = MATCHUP_GAMES,
): MatchupRun | null {
  if (a.library.length < 40 || b.library.length < 40) return null;
  const sortDeck = (d: MatchDeck): MatchDeck => ({ ...d, library: d.library.slice().sort(byName) });
  const decks: [MatchDeck, MatchDeck] = [sortDeck(a), sortDeck(b)];
  const rng = makeRng(MATCHUP_SEED);
  const results: MatchGame[] = [];
  const total = Math.ceil(games / 2) * 2;
  return {
    total,
    get played() {
      return results.length;
    },
    step(count) {
      const end = Math.min(total, results.length + Math.max(0, count));
      while (results.length < end) results.push(playMatch(decks, results.length % 2, rng));
    },
    result() {
      if (results.length < total) return null;
      return {
        games: total,
        unresolved: round3(results.filter((g) => g.winner < 0).length / total),
        sides: [summarise(results, 0, a.name), summarise(results, 1, b.name)],
      };
    },
  };
}

/** Plays `games` games of `a` against `b` (rounded up to an even number so each starts half). */
export function simulateMatchup(
  a: MatchDeck,
  b: MatchDeck,
  games: number = MATCHUP_GAMES,
): MatchupResult | null {
  const run = createMatchupRun(a, b, games);
  if (!run) return null;
  run.step(run.total);
  return run.result();
}
