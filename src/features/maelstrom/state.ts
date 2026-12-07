// Mana Maelstrom game state and pure transitions: seat order, each upkeep's mana entry, the Boon on
// the stack and the game log. Saved per tab (sessionStorage) so a reload doesn't lose the game.
import { boonById, type BoonTier } from "../../data/maelstrom-boons";
import type { Rng } from "./dice";
import { drawBoon, eyeOfTheStorm, type DrawnBoon } from "./draw";
import { readTier, rollTier, type Axis, type TierReading } from "./tiers";

export interface MaelstromDeck {
  name: string;
  player: string;
  commander: string;
  spark: number;
  scores: Record<Axis, number>;
  color?: string;
}

/** "stack" only while Eye of the Storm waits for its d100; every other Boon is dealt "resolved".
 * "countered" comes from games saved when the app tracked counters. */
export type Outcome = "stack" | "resolved" | "countered";

export interface Turn {
  seat: number;
  round: number;
  mana: number;
  reading: TierReading;
  tier: BoonTier;
  boon: DrawnBoon;
  outcome: Outcome;
  /** False while the player is still taking their turn, after their Boon is dealt. Games
   * saved before the End turn button have no value here, which counts as ended. */
  ended?: boolean;
  /** When the turn began (its Boon was summoned) and ended, in ms since 1970: the turn clocks.
   * Turns saved before the clocks have neither and count no time. */
  startedAt?: number;
  endedAt?: number;
}

export interface MaelstromGame {
  version: 1;
  key: string;
  title: string;
  /** In turn order. */
  seats: MaelstromDeck[];
  /** Seats whose player has left the game; they are skipped. */
  out: number[];
  started: boolean;
  turns: Turn[];
}

export type Phase = "setup" | "upkeep" | "stack" | "turn" | "over";

export const MANA_MAX = 99;

export function newGame(
  key: string,
  title: string,
  decks: readonly MaelstromDeck[],
): MaelstromGame {
  return { version: 1, key, title, seats: [...decks], out: [], started: false, turns: [] };
}

export const lastTurn = (game: MaelstromGame): Turn | undefined =>
  game.turns[game.turns.length - 1];

const live = (game: MaelstromGame): number[] =>
  game.seats.map((_, i) => i).filter((i) => !game.out.includes(i));

export function phase(game: MaelstromGame): Phase {
  if (!game.started) return "setup";
  if (lastTurn(game)?.outcome === "stack") return "stack";
  if (live(game).length < 2) return "over";
  return lastTurn(game)?.ended === false ? "turn" : "upkeep";
}

/** The player's turn is still going: their Boon is on the stack, or they haven't tapped End turn. */
export const inProgress = (turn: Turn | undefined): boolean =>
  turn?.outcome === "stack" || turn?.ended === false;

/** The seat whose upkeep or turn it is (or whose Boon is on the stack). */
export function activeSeat(game: MaelstromGame): number | null {
  const last = lastTurn(game);
  if (last && inProgress(last)) return last.seat;
  const seats = live(game);
  if (!seats.length) return null;
  if (!last) return seats[0];
  return seats.find((s) => s > last.seat) ?? seats[0];
}

export function currentRound(game: MaelstromGame): number {
  const last = lastTurn(game);
  if (!last) return 1;
  if (inProgress(last)) return last.round;
  const next = activeSeat(game);
  return next !== null && next <= last.seat ? last.round + 1 : last.round;
}

/** The game turn shown on the turn tracker. It goes up by one once every player still in the game
 * has had their upkeep; when the storm has passed it stays on the last turn played. */
export function gameTurn(game: MaelstromGame): number {
  if (phase(game) === "over") return lastTurn(game)?.round ?? 1;
  return currentRound(game);
}

export type TurnMark = "done" | "now" | "waiting";

/** Each player still in, in turn order, and where they are in this game turn. */
export function turnProgress(game: MaelstromGame): { seat: number; mark: TurnMark }[] {
  const turn = gameTurn(game);
  const now = phase(game) === "over" ? null : activeSeat(game);
  return live(game).map((seat) => ({
    seat,
    mark:
      seat === now
        ? "now"
        : game.turns.some((t) => t.round === turn && t.seat === seat)
          ? "done"
          : "waiting",
  }));
}

/** The seat whose mana is entered next: the player at their upkeep, or, while a player's Boon is
 * on the stack or they take their turn, the next player still in. */
export function nextSeat(game: MaelstromGame): number | null {
  const p = phase(game);
  if (p === "upkeep") return activeSeat(game);
  const last = lastTurn(game);
  if ((p !== "stack" && p !== "turn") || !last) return null;
  const seats = live(game).filter((s) => s !== last.seat);
  return seats.find((s) => s > last.seat) ?? seats[0] ?? null;
}

export interface TurnTime {
  /** Time spent on the seat's finished turns, in ms. */
  spent: number;
  /** When the seat's turn under way began, or null when it isn't their turn. */
  since: number | null;
}

/** A player's cumulative turn clock: every turn from its Boon being summoned to End turn. */
export function turnTime(game: MaelstromGame, seat: number): TurnTime {
  let spent = 0;
  let since: number | null = null;
  for (const t of game.turns) {
    if (t.seat !== seat || t.startedAt === undefined) continue;
    if (t.endedAt !== undefined) spent += Math.max(0, t.endedAt - t.startedAt);
    else if (inProgress(t)) since = t.startedAt;
  }
  return { spent, since };
}

/** Mana the seat entered at the start of its most recent turn. */
export function lastMana(game: MaelstromGame, seat: number): number | null {
  for (let i = game.turns.length - 1; i >= 0; i--)
    if (game.turns[i].seat === seat) return game.turns[i].mana;
  return null;
}

export function moveSeat(game: MaelstromGame, index: number, delta: -1 | 1): MaelstromGame {
  const target = index + delta;
  if (game.started || target < 0 || target >= game.seats.length) return game;
  const seats = [...game.seats];
  [seats[index], seats[target]] = [seats[target], seats[index]];
  return { ...game, seats };
}

export const start = (game: MaelstromGame): MaelstromGame => ({ ...game, started: true });

const boonIds = (boon: DrawnBoon): string[] => [boon.id, ...(boon.extras ?? []).flatMap(boonIds)];

/** Enters the active player's mana and draws their Boon onto the stack. */
export function summon(
  game: MaelstromGame,
  mana: number,
  rng: Rng,
  now = Date.now(),
): MaelstromGame {
  const seat = activeSeat(game);
  if (phase(game) !== "upkeep" || seat === null) return game;
  const amount = Math.max(0, Math.min(MANA_MAX, Math.round(mana) || 0));
  const me = game.seats[seat];
  const opponents = live(game)
    .filter((s) => s !== seat)
    .map((s) => ({ seat: s, ...game.seats[s], lastMana: lastMana(game, s) }));
  const reading = readTier({ seat, ...me }, amount, opponents);
  const tier = rollTier(reading.odds, rng);
  const boon = drawBoon(tier, reading.favoured, seen(game, seat), rng);
  const turn: Turn = {
    seat,
    round: currentRound(game),
    mana: amount,
    reading,
    tier,
    boon,
    outcome: boon.awaitingRoll ? "stack" : "resolved",
    ended: false,
    startedAt: now,
  };
  return { ...game, turns: [...game.turns, turn] };
}

const seen = (game: MaelstromGame, seat: number): Set<string> =>
  new Set(game.turns.filter((t) => t.seat === seat).flatMap((t) => boonIds(t.boon)));

/** Eye of the Storm: the player enters their real d100 and its Boons are drawn. */
export function enterEyeRoll(game: MaelstromGame, d100: number, rng: Rng): MaelstromGame {
  const last = lastTurn(game);
  if (last?.outcome !== "stack" || !last.boon.awaitingRoll) return game;
  const boon = eyeOfTheStorm(last.boon, d100, last.reading.favoured, seen(game, last.seat), rng);
  return {
    ...game,
    turns: [...game.turns.slice(0, -1), { ...last, boon, outcome: "resolved" }],
  };
}

/** The player has finished their turn: the next player's upkeep comes up. */
export function endTurn(game: MaelstromGame, now = Date.now()): MaelstromGame {
  const last = lastTurn(game);
  if (phase(game) !== "turn" || !last) return game;
  return { ...game, turns: [...game.turns.slice(0, -1), { ...last, ended: true, endedAt: now }] };
}

/** Ends the player's turn and, with the next player's mana, puts their Boon on the stack. */
export function passTurn(
  game: MaelstromGame,
  mana: number,
  rng: Rng,
  now = Date.now(),
): MaelstromGame {
  if (phase(game) !== "turn") return game;
  return summon(endTurn(game, now), mana, rng, now);
}

/** Takes the player's Boon back while their turn is still going, for a mistyped mana count. */
export function undo(game: MaelstromGame): MaelstromGame {
  return inProgress(lastTurn(game)) ? { ...game, turns: game.turns.slice(0, -1) } : game;
}

export function toggleOut(game: MaelstromGame, seat: number, now = Date.now()): MaelstromGame {
  if (phase(game) === "stack") return game;
  const leaving = !game.out.includes(seat);
  const out = leaving ? [...game.out, seat] : game.out.filter((s) => s !== seat);
  // A player who leaves during their own turn ends it.
  const last = lastTurn(game);
  const turns =
    leaving && last?.seat === seat && last.ended === false
      ? [...game.turns.slice(0, -1), { ...last, ended: true, endedAt: now }]
      : game.turns;
  return { ...game, out, turns };
}

/** Who "the Archmage" can mean for this Boon: the strongest deck and the most mana. */
export function archmages(game: MaelstromGame, turn: Turn): string[] {
  const names: string[] = [];
  const { sparkLeader, manaLeader } = turn.reading;
  if (sparkLeader !== null) names.push(`${seatLabel(game, sparkLeader)} (strongest deck)`);
  if (manaLeader !== null && manaLeader !== sparkLeader)
    names.push(`${seatLabel(game, manaLeader)} (most mana)`);
  return names;
}

export const seatLabel = (game: MaelstromGame, seat: number): string =>
  game.seats[seat]?.player || game.seats[seat]?.commander || `Seat ${seat + 1}`;

const storageKey = (key: string): string => `pm-maelstrom:${key}`;

export function saveGame(storage: Storage | null, game: MaelstromGame): void {
  try {
    storage?.setItem(storageKey(game.key), JSON.stringify(game));
  } catch {
    // Storage full or blocked: the game still runs, it just won't survive a reload.
  }
}

export function clearGame(storage: Storage | null, key: string): void {
  try {
    storage?.removeItem(storageKey(key));
  } catch {
    // Nothing to clear.
  }
}

/** A saved game for this battle, if it has the same decks in some order. */
export function loadGame(
  storage: Storage | null,
  key: string,
  decks: readonly MaelstromDeck[],
): MaelstromGame | null {
  try {
    const raw = storage?.getItem(storageKey(key));
    if (!raw) return null;
    const game = JSON.parse(raw) as MaelstromGame;
    if (game?.version !== 1 || !Array.isArray(game.seats) || !Array.isArray(game.turns))
      return null;
    const names = (list: readonly MaelstromDeck[]) =>
      list
        .map((d) => d.name)
        .sort()
        .join("\n");
    if (names(game.seats) !== names(decks)) return null;
    // Games saved before the tier odds (078 and earlier) start afresh.
    if (game.turns.some((t) => !boonById(t.boon?.id) || !t.reading?.odds)) return null;
    return { ...game, out: Array.isArray(game.out) ? game.out : [] };
  } catch {
    return null;
  }
}
