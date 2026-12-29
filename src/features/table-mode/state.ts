// Table mode's game: turn order, whose turn it is and the clocks (services/table-turns.ts). Pure transitions,
// saved on this device so closing the app doesn't lose the game.
import {
  gameTimeOf,
  isOpen,
  lastTurnOf,
  liveSeats,
  activeSeatOf,
  roundOf,
  type TableTurn,
} from "../../services/table-turns";

export interface TableSeat {
  name: string;
  player: string;
  uid?: string | null;
  commander: string;
}

export interface TableGame {
  version: 1;
  /** The Gathering id, or "sample". */
  key: string;
  title: string;
  /** In turn order once the first turn has begun. */
  seats: TableSeat[];
  /** Seats whose player is out of the game; they are skipped. */
  out: number[];
  turns: TableTurn[];
  /** What the battle needs to be logged once it is over; src/app/table-mode.ts owns its shape. */
  battle: unknown;
}

export type TableStart = Pick<TableGame, "key" | "title" | "seats" | "battle">;

export const newGame = (from: TableStart): TableGame => ({
  version: 1,
  key: from.key,
  title: from.title,
  seats: [...from.seats],
  out: [],
  turns: [],
  battle: from.battle,
});

export const hasStarted = (game: TableGame): boolean => game.turns.length > 0;
export const seatLabel = (seat: TableSeat): string => seat.player || seat.commander || seat.name;

/** The seat taking its turn, or null before the game and once one player is left. */
export function activeSeat(game: TableGame): number | null {
  const last = lastTurnOf(game);
  return last && isOpen(last) ? last.seat : null;
}
export const gameTurn = (game: TableGame): number => lastTurnOf(game)?.round ?? 1;

function openNext(game: TableGame, now: number): TableGame {
  const seat = activeSeatOf(game);
  if (seat === null || liveSeats(game).length < 2) return game;
  const turn: TableTurn = { seat, round: roundOf(game), ended: false, startedAt: now };
  return { ...game, turns: [...game.turns, turn] };
}
function closeTurn(game: TableGame, now: number): TableGame {
  const last = lastTurnOf(game);
  return last && isOpen(last)
    ? { ...game, turns: [...game.turns.slice(0, -1), { ...last, ended: true, endedAt: now }] }
    : game;
}

/** Seats everyone in this order (positions in `seats`) and starts the first player's turn. */
export function begin(game: TableGame, order: readonly number[], now = Date.now()): TableGame {
  if (hasStarted(game)) return game;
  return openNext({ ...game, seats: order.map((i) => game.seats[i]) }, now);
}

export const endTurn = (game: TableGame, now = Date.now()): TableGame =>
  activeSeat(game) === null ? game : openNext(closeTurn(game, now), now);

/** End turn tapped too early: the previous player's turn goes on as if it never ended. */
export function canUndo(game: TableGame): boolean {
  const before = game.turns[game.turns.length - 2];
  return activeSeat(game) !== null && !!before && !game.out.includes(before.seat);
}
export function undo(game: TableGame): TableGame {
  if (!canUndo(game)) return game;
  const { seat, round, startedAt } = game.turns[game.turns.length - 2];
  return { ...game, turns: [...game.turns.slice(0, -2), { seat, round, startedAt, ended: false }] };
}

/** Takes a player out of the game, or brings them back. Leaving on their own turn ends it. */
export function toggleOut(game: TableGame, seat: number, now = Date.now()): TableGame {
  if (game.out.includes(seat)) {
    const next = { ...game, out: game.out.filter((s) => s !== seat) };
    return activeSeat(next) === null ? openNext(next, now) : next;
  }
  const next = { ...game, out: [...game.out, seat] };
  if (liveSeats(next).length < 2) return closeTurn(next, now);
  return activeSeat(game) === seat ? openNext(closeTurn(next, now), now) : next;
}

/** "Turn 9 · 1 h 02 min". */
export function lengthLabel(game: TableGame, now = Date.now()): string {
  const { spent, since } = gameTimeOf(game);
  const minutes = Math.round((spent + (since === null ? 0 : now - since)) / 60000);
  const time =
    minutes < 60
      ? `${minutes} min`
      : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")} min`;
  return `Turn ${gameTurn(game)} · ${time}`;
}

const storageKey = (key: string): string => `pm-table:${key}`;

export function saveGame(storage: Storage | null, game: TableGame): void {
  try {
    storage?.setItem(storageKey(game.key), JSON.stringify(game));
  } catch {
    // Storage full or blocked: the game still runs, it just won't survive a reload.
  }
}

export function savedGame(storage: Storage | null, key: string): TableGame | null {
  try {
    const game = JSON.parse(storage?.getItem(storageKey(key)) ?? "null") as TableGame | null;
    return game?.version === 1 &&
      [game.seats, game.out, game.turns].every(Array.isArray) &&
      game.turns.every((turn) => !!game.seats[turn?.seat])
      ? game
      : null;
  } catch {
    return null;
  }
}

/** The saved game for this battle, if the same players are playing the same decks. */
export function loadGame(storage: Storage | null, from: TableStart): TableGame | null {
  const game = savedGame(storage, from.key);
  const names = (seats: readonly TableSeat[]): string =>
    seats
      .map((s) => `${s.player}\t${s.name}\t${s.commander}`)
      .sort()
      .join("\n");
  return game && names(game.seats) === names(from.seats) ? game : null;
}
