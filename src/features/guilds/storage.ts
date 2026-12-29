// War of the Guilds saves: the open game and the tasks dealt in earlier games, both on this device
// (localStorage), so closing the app doesn't lose the game and a table that plays every week keeps getting new ones.
import { guildBoonById } from "../../data/guilds/boons";
import { taskById } from "../../data/guilds/tasks";
import type { GuildGame, GuildSeat } from "./state";

const gameKey = (key: string): string => `pm-guilds:${key}`;
const SEEN_KEY = "pm-guilds-seen";
const SEEN_MAX = 1500;

export function saveGame(storage: Storage | null, game: GuildGame): void {
  try {
    storage?.setItem(gameKey(game.key), JSON.stringify(game));
  } catch {
    // Storage full or blocked: the game still runs, it just won't survive a reload.
  }
}

export function clearGame(storage: Storage | null, key: string): void {
  try {
    storage?.removeItem(gameKey(key));
  } catch {
    // Nothing to clear.
  }
}

const names = (seats: readonly GuildSeat[]): string =>
  seats
    .map((s) => s.name)
    .sort()
    .join("\n");

/** The raw saved game, for its own seats; loadGame() is what checks it. */
export function savedGame(storage: Storage | null, key: string): GuildGame | null {
  try {
    const game = JSON.parse(storage?.getItem(gameKey(key)) ?? "null") as GuildGame | null;
    return Array.isArray(game?.seats) ? game : null;
  } catch {
    return null;
  }
}

/** A saved game for this battle, if it has the same decks in some order and every task still exists. */
export function loadGame(
  storage: Storage | null,
  key: string,
  seats: readonly GuildSeat[],
): GuildGame | null {
  try {
    const game = JSON.parse(storage?.getItem(gameKey(key)) ?? "null") as GuildGame | null;
    if (game?.version !== 1 || names(game.seats) !== names(seats)) return null;
    const tasks = [
      ...game.log.map((e) => e.task),
      ...game.players.flatMap((p) => (p.task ? [p.task.id] : [])),
    ];
    const boons = game.players.flatMap((p) => [...p.drawn, ...p.due, ...(p.bank ? [p.bank] : [])]);
    if (!tasks.every(taskById) || !boons.every(guildBoonById)) return null;
    return game;
  } catch {
    return null;
  }
}

/** The tasks dealt in earlier games, oldest first. */
export function loadSeen(storage: Storage | null): string[] {
  try {
    const list = JSON.parse(storage?.getItem(SEEN_KEY) ?? "[]") as unknown;
    return Array.isArray(list) ? list.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/** Remembers tasks as just seen. */
export function saveSeen(storage: Storage | null, ids: readonly string[]): void {
  if (!ids.length) return;
  try {
    const kept = loadSeen(storage).filter((id) => !ids.includes(id));
    storage?.setItem(SEEN_KEY, JSON.stringify([...kept, ...ids].slice(-SEEN_MAX)));
  } catch {
    // Storage full or blocked: tasks may repeat between games.
  }
}
