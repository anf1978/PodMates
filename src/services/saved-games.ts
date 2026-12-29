// Which game companions (Mana Maelstrom, War of the Guilds, Table mode) are still going on this device, so the page can offer
// to resume one after the app was closed. Each game saves itself; this keeps the list and clears out old ones.
import { emit } from "./events";

export type GameKind = "maelstrom" | "guilds" | "table";
const KINDS: readonly string[] = ["maelstrom", "guilds", "table"] satisfies GameKind[];
export interface SavedGame {
  kind: GameKind;
  /** The Gathering id, or "sample". */
  key: string;
  title: string;
  /** When it was last played. */
  at: number;
}

const LIST_KEY = "pm-open-games";
/** A game nobody touched for two days is over. */
const KEEP_MS = 48 * 60 * 60 * 1000;

export function deviceStore(): Storage | null {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

function read(): SavedGame[] {
  try {
    const list = JSON.parse(deviceStore()?.getItem(LIST_KEY) ?? "[]") as SavedGame[];
    return Array.isArray(list)
      ? list.filter(
          (g) => KINDS.includes(g?.kind) && typeof g.key === "string" && typeof g.at === "number",
        )
      : [];
  } catch {
    return [];
  }
}

function write(list: readonly SavedGame[]): void {
  try {
    deviceStore()?.setItem(LIST_KEY, JSON.stringify(list));
  } catch {
    // Storage full or blocked: the game still runs, it just can't be offered again.
  }
}

const same = (kind: GameKind, key: string) => (g: SavedGame) => g.kind === kind && g.key === key;

function drop(game: SavedGame): void {
  try {
    deviceStore()?.removeItem(`pm-${game.kind}:${game.key}`);
  } catch {
    // Nothing to clear.
  }
}

/** The games still going, newest first. Forgets, and deletes, those untouched for two days. */
export function savedGames(now = Date.now()): SavedGame[] {
  const list = read();
  const fresh = list.filter((g) => now - g.at < KEEP_MS);
  if (fresh.length < list.length) {
    list.filter((g) => !fresh.includes(g)).forEach(drop);
    write(fresh);
  }
  return fresh.sort((a, b) => b.at - a.at);
}

export function rememberGame(game: Omit<SavedGame, "at">, now = Date.now()): void {
  write([...read().filter((g) => !same(game.kind, game.key)(g)), { ...game, at: now }]);
  emit("games:changed", undefined);
}

/** Takes a finished or discarded game off the list, with its save. */
export function forgetGame(kind: GameKind, key: string): void {
  read().filter(same(kind, key)).forEach(drop);
  write(read().filter((g) => !same(kind, key)(g)));
  emit("games:changed", undefined);
}
