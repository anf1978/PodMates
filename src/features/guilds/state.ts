// War of the Guilds game state and pure transitions: pledges, turns, each player's secret task and rank, the
// final task's Rumour, Boons and the one banked Boon, and the win. Saved per tab by storage.ts.
import {
  activeSeatOf,
  lastTurnOf,
  liveSeats,
  roundOf,
  isOpen,
  swapped,
  type TableTurn,
} from "../../services/table-turns";
import { guildBoonById, type BoonLevel } from "../../data/guilds/boons";
import { ENDINGS } from "../../data/guilds/endings";
import { GUILDS, type GuildId, type Level, type Trait } from "../../data/guilds/guilds";
import { taskById } from "../../data/guilds/tasks";
import { dealTask, drawGuildBoon, type Rng } from "./deal";
import { suggestGuild } from "./traits";

export interface GuildSeat {
  name: string;
  player: string;
  /** The player's account, for their avatar (games saved before 142 have none). */
  uid?: string | null;
  commander: string;
  spark: number;
  /** The deck's colour identity, "WUBRG" letters. */
  colors: string;
  traits: readonly Trait[];
  color?: string;
}

export interface HeldTask {
  id: string;
  rival: number | null;
  /** The player's turns that ended with it still undone. */
  turns: number;
  /** Its Rumour has been read aloud. Only a fifth-rank task has one. */
  heard: boolean;
}

export interface PlayerState {
  guild: GuildId;
  level: Level;
  task: HeldTask | null;
  /** The one change allowed at this level has been used. */
  changed: boolean;
  /** Boon ids: the secret one banked, those arriving next turn and all ever drawn. */
  bank: string | null;
  due: readonly string[];
  drawn: readonly string[];
}

export type Result = "done" | "failed" | "changed" | "void";

export interface Entry {
  round: number;
  seat: number;
  level: Level;
  task: string;
  rival: number | null;
  /** Turns it was held before this one. */
  turns: number;
  result: Result;
}

/** What became of a Boon. "given up": the bank holds only one. */
export type BoonFate = "used" | "saved" | "next turn" | "given up" | "used from the bank";

export interface BoonEntry {
  round: number;
  seat: number;
  boon: string;
  fate: BoonFate;
}

/** A task held for this many turns may be swapped without using up the rank's one swap. */
export const FREE_SWAP_AFTER = 3;

export interface GuildTurn extends TableTurn {
  /** Boons that arrived at the start of this turn. */
  arrived: readonly string[];
  /** A task became impossible and was swapped for free. */
  replaced?: boolean;
  /** The task in hand came from a swap this turn. */
  swapped?: boolean;
}

export interface GuildGame {
  version: 1;
  key: string;
  title: string;
  seats: readonly GuildSeat[];
  players: readonly PlayerState[];
  out: readonly number[];
  started: boolean;
  turns: readonly GuildTurn[];
  log: readonly Entry[];
  /** Absent from games saved before it was kept. */
  boons?: readonly BoonEntry[];
  /** "claim": the task is shown to the table, which must agree. "reward": its Boon is being taken. */
  stage: "claim" | "reward" | null;
  /** The Boon just won, while `stage` is "reward". */
  reward: string | null;
  finished: boolean;
  winner: { seat: number; ending: number; how: "task" | "last" } | null;
}

export type Phase = "setup" | "handover" | "rumour" | "play" | "claim" | "reward" | "over";

export function newGame(key: string, title: string, seats: readonly GuildSeat[]): GuildGame {
  return {
    version: 1,
    key,
    title,
    seats: [...seats],
    players: seats.map((seat) => ({
      guild: suggestGuild(seat.colors, seat.traits),
      level: 1,
      task: null,
      changed: false,
      bank: null,
      due: [],
      drawn: [],
    })),
    out: [],
    started: false,
    turns: [],
    log: [],
    stage: null,
    reward: null,
    finished: false,
    winner: null,
  };
}

export const seatLabel = (game: GuildGame, seat: number): string =>
  game.seats[seat]?.player || game.seats[seat]?.commander || `Seat ${seat + 1}`;

export const activeSeat = (game: GuildGame): number | null => activeSeatOf(game);

/** The Rumour about a player's task: only the task that could win the game has one. */
export const rumourOf = (player: PlayerState | undefined): string | null =>
  (player?.task && taskById(player.task.id)?.rumour) || null;

export function phase(game: GuildGame): Phase {
  if (!game.started) return "setup";
  if (game.finished) return "over";
  if (game.stage) return game.stage;
  const last = lastTurnOf(game);
  if (!last || !isOpen(last)) return "handover";
  const player = game.players[last.seat];
  return rumourOf(player) && !player?.task?.heard ? "rumour" : "play";
}

const withPlayer = (game: GuildGame, seat: number, patch: Partial<PlayerState>): GuildGame => ({
  ...game,
  players: game.players.map((p, i) => (i === seat ? { ...p, ...patch } : p)),
});

const withTurn = (game: GuildGame, patch: Partial<GuildTurn>): GuildGame => ({
  ...game,
  turns: game.turns.map((t, i) => (i === game.turns.length - 1 ? { ...t, ...patch } : t)),
});

export function moveSeat(game: GuildGame, index: number, delta: -1 | 1): GuildGame {
  if (game.started) return game;
  return {
    ...game,
    seats: swapped(game.seats, index, delta),
    players: swapped(game.players, index, delta),
  };
}

export const pledge = (game: GuildGame, seat: number, guild: GuildId): GuildGame =>
  game.started ? game : withPlayer(game, seat, { guild });

export const start = (game: GuildGame): GuildGame => ({ ...game, started: true });

/** How far a deck's Command Spark is above the average of the players still in. */
export function sparkGap(game: GuildGame, seat: number): number {
  const live = liveSeats(game);
  const mean = live.reduce((sum, s) => sum + (game.seats[s]?.spark ?? 0), 0) / (live.length || 1);
  return (game.seats[seat]?.spark ?? mean) - mean;
}

function deal(game: GuildGame, seat: number, rng: Rng, history: readonly string[]): GuildGame {
  const me = game.players[seat] as PlayerState;
  const opponents = liveSeats(game)
    .filter((s) => s !== seat)
    .map((s) => ({
      seat: s,
      guild: (game.players[s] as PlayerState).guild,
      targeted: game.players.filter((p, i) => i !== seat && p.task?.rival === s).length,
    }));
  const dealt = dealTask(
    {
      guild: me.guild,
      level: me.level,
      traits: (game.seats[seat] as GuildSeat).traits,
      sparkGap: sparkGap(game, seat),
      round: roundOf(game),
      opponents,
      used: new Set([
        ...game.log.map((e) => e.task),
        ...game.players.flatMap((p) => (p.task ? [p.task.id] : [])),
      ]),
      history,
    },
    rng,
  );
  return withPlayer(game, seat, { task: { ...dealt, turns: 0, heard: false } });
}

/** The next player takes the phone: their Boons arrive and, without a task in hand, they are dealt one. */
export function beginTurn(
  game: GuildGame,
  rng: Rng,
  history: readonly string[] = [],
  now = Date.now(),
): GuildGame {
  const seat = activeSeat(game);
  if (phase(game) !== "handover" || seat === null) return game;
  const me = game.players[seat] as PlayerState;
  const turn: GuildTurn = {
    seat,
    round: roundOf(game),
    ended: false,
    startedAt: now,
    arrived: me.due,
  };
  const next = withPlayer({ ...game, turns: [...game.turns, turn] }, seat, { due: [] });
  return me.task ? next : deal(next, seat, rng, history);
}

export function readAloud(game: GuildGame): GuildGame {
  const seat = activeSeat(game);
  if (phase(game) !== "rumour" || seat === null) return game;
  const task = (game.players[seat] as PlayerState).task as HeldTask;
  return withPlayer(game, seat, { task: { ...task, heard: true } });
}

export const guildName = (game: GuildGame, seat: number): string =>
  GUILDS[(game.players[seat] as PlayerState).guild].name;

/** The task in words, with the rival filled in. */
export function taskText(game: GuildGame, id: string, rival: number | null): string {
  const text = taskById(id)?.text ?? "";
  if (rival === null) return text;
  const guild = guildName(game, rival);
  return text.replaceAll("{rival}", `${seatLabel(game, rival)} (${guild})`);
}

/** Closes the active player's task with a result, into the log. */
function close(game: GuildGame, seat: number, result: Result): GuildGame {
  const me = game.players[seat] as PlayerState;
  if (!me.task) return game;
  const { id, rival, turns } = me.task;
  const entry: Entry = {
    round: roundOf(game),
    seat,
    level: me.level,
    task: id,
    rival,
    turns,
    result,
  };
  return withPlayer({ ...game, log: [...game.log, entry] }, seat, { task: null });
}

const acting = (game: GuildGame): PlayerState | null => {
  const seat = activeSeat(game);
  return phase(game) === "play" && seat !== null ? (game.players[seat] ?? null) : null;
};

/** The player says it's done: their task is turned face up for the table to check. */
export const claim = (game: GuildGame): GuildGame =>
  acting(game)?.task ? { ...game, stage: "claim" } : game;

/** The table doesn't agree: back to the turn, though the secret is out. */
export const dispute = (game: GuildGame): GuildGame =>
  game.stage === "claim" ? { ...game, stage: null } : game;

export function agree(game: GuildGame, rng: Rng): GuildGame {
  const seat = activeSeat(game);
  if (game.stage !== "claim" || seat === null) return game;
  const me = game.players[seat] as PlayerState;
  const next = close(game, seat, "done");
  if (me.level === 5) return win({ ...next, stage: null }, seat, "task", rng);
  const boon = drawGuildBoon(me.level as BoonLevel, me.guild, new Set(me.drawn), rng);
  return withPlayer({ ...next, stage: "reward", reward: boon.id }, seat, {
    level: (me.level + 1) as Level,
    changed: false,
    drawn: [...me.drawn, boon.id],
  });
}

const noted = (game: GuildGame, seat: number, boon: string, fate: BoonFate): GuildGame => ({
  ...game,
  boons: [...(game.boons ?? []), { round: roundOf(game), seat, boon, fate }],
});

/** What to do with a secret Boon just won: save it (giving up any other), keep the old one, or use it now. */
export type RewardChoice = "save" | "old" | "use";

/** Puts the Boon where it belongs. Only a secret one leaves the player a choice. */
export function takeReward(game: GuildGame, choice: RewardChoice = "save"): GuildGame {
  const seat = activeSeat(game);
  const boon = game.reward ? guildBoonById(game.reward) : undefined;
  if (game.stage !== "reward" || seat === null || !boon) return game;
  const me = game.players[seat] as PlayerState;
  const next: GuildGame = { ...game, stage: null, reward: null };
  if (boon.when === "next")
    return withPlayer(noted(next, seat, boon.id, "next turn"), seat, { due: [...me.due, boon.id] });
  if (boon.when === "now" || choice === "use") return noted(next, seat, boon.id, "used");
  if (choice === "old" && me.bank) return noted(next, seat, boon.id, "given up");
  const freed = me.bank ? noted(next, seat, me.bank, "given up") : next;
  return withPlayer(noted(freed, seat, boon.id, "saved"), seat, { bank: boon.id });
}

/** A banked Boon is used, on anyone's turn. */
export function useBank(game: GuildGame, seat: number): GuildGame {
  const boon = game.players[seat]?.bank;
  return boon
    ? withPlayer(noted(game, seat, boon, "used from the bank"), seat, { bank: null })
    : game;
}

/** Held so long that swapping it costs nothing. */
export const freeSwap = (player: PlayerState | undefined): boolean =>
  (player?.task?.turns ?? 0) >= FREE_SWAP_AFTER;

/** Swaps the task for another at once: once per level, and for free when it has been held long enough. */
export function change(game: GuildGame, rng: Rng, history: readonly string[] = []): GuildGame {
  const me = acting(game);
  const seat = activeSeat(game);
  const free = freeSwap(me ?? undefined);
  if (!me?.task || (me.changed && !free) || seat === null) return game;
  const closed = withPlayer(close(game, seat, "changed"), seat, { changed: me.changed || !free });
  return withTurn(deal(closed, seat, rng, history), { swapped: true });
}

/** Gives the task up: another at the same level comes at the player's next turn. */
export function fail(game: GuildGame): GuildGame {
  const seat = activeSeat(game);
  return acting(game)?.task && seat !== null ? close(game, seat, "failed") : game;
}

/** Ends the turn. A task still undone is held. */
export function endTurn(game: GuildGame, now = Date.now()): GuildGame {
  const seat = activeSeat(game);
  if (phase(game) !== "play" || seat === null) return game;
  const { task } = game.players[seat] as PlayerState;
  const held = task ? withPlayer(game, seat, { task: { ...task, turns: task.turns + 1 } }) : game;
  return withTurn(held, { ended: true, endedAt: now });
}

function win(game: GuildGame, seat: number, how: "task" | "last", rng: Rng): GuildGame {
  const endings = ENDINGS[(game.players[seat] as PlayerState).guild];
  const ending = Math.floor(rng() * endings.length);
  return finish({ ...game, winner: { seat, ending, how } });
}

/** Stops the war (with or without a winner): every secret comes out. */
export function finish(game: GuildGame, now = Date.now()): GuildGame {
  const ended = isOpen(lastTurnOf(game)) ? withTurn(game, { ended: true, endedAt: now }) : game;
  return { ...ended, stage: null, reward: null, finished: true };
}

/** A task that can no longer be done: its rival has left, or too few opponents remain. */
export function impossible(game: GuildGame, seat: number): boolean {
  const held = game.players[seat]?.task;
  if (!held) return false;
  const foes = liveSeats(game).filter((s) => s !== seat).length;
  return (
    (held.rival !== null && game.out.includes(held.rival)) || foes < (taskById(held.id)?.foes ?? 1)
  );
}

/** Marks a player as out of the game, or back in. Tasks this makes impossible are replaced for free. */
export function toggleOut(
  game: GuildGame,
  seat: number,
  rng: Rng,
  history: readonly string[] = [],
  now = Date.now(),
): GuildGame {
  if (!game.started || game.finished || game.stage) return game;
  const leaving = !game.out.includes(seat);
  const active = activeSeat(game);
  let next: GuildGame = {
    ...game,
    out: leaving ? [...game.out, seat] : game.out.filter((s) => s !== seat),
  };
  if (!leaving) return next;
  const last = lastTurnOf(game);
  if (last?.seat === seat && isOpen(last)) next = withTurn(next, { ended: true, endedAt: now });
  const live = liveSeats(next);
  if (live.length === 1) return win(next, live[0] as number, "last", rng);
  for (const s of live)
    if (impossible(next, s)) {
      next = close(next, s, "void");
      // The player whose turn it is gets another at once; everyone else at their next turn.
      if (s === active && isOpen(lastTurnOf(next)))
        next = withTurn(deal(next, s, rng, history), { replaced: true });
    }
  return next;
}
