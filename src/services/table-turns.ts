// Turn order for the in-game companions (Mana Maelstrom, War of the Guilds): whose turn it is, the game
// turn, and each player's turn clock. Pure; each game adds its own fields to its turns and seats.

export interface TableTurn {
  seat: number;
  round: number;
  /** False while the player is still taking their turn. */
  ended?: boolean;
  /** When the turn began and ended, in ms since 1970: the turn clocks. */
  startedAt?: number;
  endedAt?: number;
}

export interface Table<T extends TableTurn = TableTurn> {
  /** In turn order. */
  seats: readonly unknown[];
  /** Seats whose player has left the game; they are skipped. */
  out: readonly number[];
  turns: readonly T[];
}

export type TurnMark = "done" | "now" | "waiting";

export interface TurnTime {
  /** Time spent on the seat's finished turns, in ms. */
  spent: number;
  /** When the seat's turn under way began, or null when it isn't their turn. */
  since: number | null;
}

export const lastTurnOf = <T extends TableTurn>(table: Table<T>): T | undefined =>
  table.turns[table.turns.length - 1];

export const isOpen = (turn: TableTurn | undefined): boolean => turn?.ended === false;

/** The seats still in the game, in turn order. */
export const liveSeats = (table: Table): number[] =>
  table.seats.map((_, i) => i).filter((i) => !table.out.includes(i));

/** The live seat after `seat` in turn order. */
export function seatAfter(table: Table, seat: number): number | null {
  const seats = liveSeats(table).filter((s) => s !== seat);
  return seats.find((s) => s > seat) ?? seats[0] ?? null;
}

/** The seat whose turn it is, or whose turn comes next. */
export function activeSeatOf(table: Table): number | null {
  const last = lastTurnOf(table);
  if (last && isOpen(last)) return last.seat;
  const seats = liveSeats(table);
  if (!last) return seats[0] ?? null;
  return seats.find((s) => s > last.seat) ?? seats[0] ?? null;
}

/** The round of the turn under way or next: up by one once every live player has had their turn. */
export function roundOf(table: Table): number {
  const last = lastTurnOf(table);
  if (!last) return 1;
  if (isOpen(last)) return last.round;
  const next = activeSeatOf(table);
  return next !== null && next <= last.seat ? last.round + 1 : last.round;
}

/** Each live player and where they are in game turn `round`; `now` is the seat taking its turn. */
export const progressOf = (
  table: Table,
  round: number,
  now: number | null,
): { seat: number; mark: TurnMark }[] =>
  liveSeats(table).map((seat) => ({
    seat,
    mark:
      seat === now
        ? "now"
        : table.turns.some((t) => t.round === round && t.seat === seat)
          ? "done"
          : "waiting",
  }));

/** A player's cumulative turn clock. */
export function turnTimeOf(table: Table, seat: number): TurnTime {
  let spent = 0;
  let since: number | null = null;
  for (const t of table.turns) {
    if (t.seat !== seat || t.startedAt === undefined) continue;
    if (t.endedAt !== undefined) spent += Math.max(0, t.endedAt - t.startedAt);
    else if (isOpen(t)) since = t.startedAt;
  }
  return { spent, since };
}

/** The whole game's clock: every player's turns, those who left included. */
export function gameTimeOf(table: Table): TurnTime {
  const times = table.seats.map((_, seat) => turnTimeOf(table, seat));
  return {
    spent: times.reduce((sum, t) => sum + t.spent, 0),
    since: times.find((t) => t.since !== null)?.since ?? null,
  };
}

/** A finished game's length, as Table mode counts it and Chronicles keeps it. */
export interface GameLength {
  turns: number;
  minutes: number;
}

/** "9 turns · 1 h 02 min". */
export function lengthLabel({ turns, minutes }: GameLength): string {
  const time =
    minutes < 60
      ? `${minutes} min`
      : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")} min`;
  return `${turns} turn${turns === 1 ? "" : "s"} · ${time}`;
}

/** `list` with the items at `index` and `index + delta` swapped, or `list` itself at either end. */
export function swapped<T>(list: readonly T[], index: number, delta: -1 | 1): readonly T[] {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
