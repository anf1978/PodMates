// What the pod's Chronicles say: who plays, who wins, what was fun. Pure; dates are the viewer's.
import type { ChronicleDoc } from "../../../services/cloud/types.ts";

export type Battle = Pick<ChronicleDoc, "decks" | "createdAt" | "feedbackResponses"> &
  Partial<Pick<ChronicleDoc, "winnerDeck" | "gatheringTitle">>;

export interface BattleMember {
  uid: string;
  displayLabel: string;
  displayName: string;
  nameClash: boolean;
}

interface Seat {
  player: string | null;
  playerName: string;
  commander: string;
  won: boolean;
}

interface ReadBattle {
  at: number;
  title: string;
  seats: Seat[];
  /** A winner (or a draw) was recorded. */
  decided: boolean;
  fun: number | null;
  moments: { text: string; by: string }[];
}

const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

/** Accounts are matched by id; older entries hold only a name, used when one member has it. */
function readBattle(entry: Battle, members: readonly BattleMember[]): ReadBattle {
  const winner = typeof entry.winnerDeck === "number" ? entry.winnerDeck : null;
  const seats = (Array.isArray(entry.decks) ? entry.decks : []).map((value, index): Seat => {
    const deck = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
    const name = text(deck.player);
    const uid = text(deck.uid);
    const member = uid
      ? members.find((m) => m.uid === uid)
      : members.find((m) => !m.nameClash && name && m.displayName === name);
    return {
      player: member?.uid || uid || (name ? `name:${name}` : null),
      playerName: member?.displayLabel || name || "A former podmate",
      commander: text(deck.commander),
      won: winner === index,
    };
  });
  const responses = Array.isArray(entry.feedbackResponses) ? entry.feedbackResponses : [];
  const ratings = responses.map((r) => r?.fun).filter((n): n is number => typeof n === "number");
  return {
    at: entry.createdAt || 0,
    title: entry.gatheringTitle || "",
    seats,
    decided: winner !== null,
    fun: ratings.length ? ratings.reduce((sum, n) => sum + n, 0) / ratings.length : null,
    moments: responses
      .map((r) => ({ text: text(r?.bestMoment), by: text(r?.displayName) || "A podmate" }))
      .filter((moment) => moment.text),
  };
}

export interface Standing {
  key: string;
  name: string;
  played: number;
  /** Battles whose result was recorded. */
  decided: number;
  wins: number;
}

export interface Rivalry {
  a: string;
  b: string;
  aName: string;
  bName: string;
  battles: number;
  aWins: number;
  bWins: number;
}

export interface BattleStats {
  total: number;
  decided: number;
  months: { label: string; count: number }[];
  players: Standing[];
  commanders: Standing[];
  rivalries: Rivalry[];
  fun: number | null;
  bestBattles: { at: number; title: string; commanders: string; fun: number }[];
  moments: { text: string; by: string; at: number }[];
}

const unique = <T>(items: readonly T[], key: (item: T) => string | null): T[] => {
  const seen = new Set<string>();
  return items.filter((item) => {
    const k = key(item);
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

/** One line per player or commander; a battle counts once however many of its decks match. */
function tally(battles: readonly ReadBattle[], by: "player" | "commander"): Standing[] {
  const rows = new Map<string, Standing>();
  for (const battle of battles)
    for (const seat of unique(battle.seats, (s) => s[by])) {
      const key = seat[by]!;
      const row = rows.get(key) || {
        key,
        name: by === "player" ? seat.playerName : key,
        played: 0,
        decided: 0,
        wins: 0,
      };
      row.played += 1;
      if (battle.decided) row.decided += 1;
      if (battle.seats.some((s) => s[by] === key && s.won)) row.wins += 1;
      rows.set(key, row);
    }
  return [...rows.values()].sort((a, b) => b.played - a.played || a.name.localeCompare(b.name));
}

function rivalries(battles: readonly ReadBattle[]): Rivalry[] {
  const pairs = new Map<string, Rivalry>();
  for (const battle of battles) {
    const seats = unique(battle.seats, (seat) => seat.player).sort((x, y) =>
      x.player!.localeCompare(y.player!),
    );
    const won = (player: string) => battle.seats.some((s) => s.player === player && s.won);
    seats.forEach((a, i) => {
      for (const b of seats.slice(i + 1)) {
        const key = `${a.player}|${b.player}`;
        const pair = pairs.get(key) || {
          a: a.player!,
          b: b.player!,
          aName: a.playerName,
          bName: b.playerName,
          battles: 0,
          aWins: 0,
          bWins: 0,
        };
        pair.battles += 1;
        if (won(pair.a)) pair.aWins += 1;
        if (won(pair.b)) pair.bWins += 1;
        pairs.set(key, pair);
      }
    });
  }
  return [...pairs.values()].sort((x, y) => y.battles - x.battles);
}

/** Each player's most-played commander (the first of a pair), by player key. */
export function usualCommanders(
  entries: readonly Battle[],
  members: readonly BattleMember[],
): Map<string, string> {
  const counts = new Map<string, Map<string, number>>();
  for (const { seats } of entries.map((entry) => readBattle(entry, members)))
    for (const { player, commander } of seats) {
      const name = commander.split(" / ")[0]!.trim();
      if (!player || !name) continue;
      const row = counts.get(player) || new Map<string, number>();
      row.set(name, (row.get(name) || 0) + 1);
      counts.set(player, row);
    }
  return new Map(
    [...counts].map(([player, row]) => [
      player,
      [...row].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]![0],
    ]),
  );
}

const monthStart = (now: number, back: number): Date => {
  const date = new Date(now);
  return new Date(date.getFullYear(), date.getMonth() - back, 1);
};

export function battleStats(
  entries: readonly Battle[],
  members: readonly BattleMember[],
  now: number,
): BattleStats {
  const battles = entries.map((entry) => readBattle(entry, members)).sort((a, b) => b.at - a.at);
  const rated = battles.filter((battle) => battle.fun !== null);
  return {
    total: battles.length,
    decided: battles.filter((battle) => battle.decided).length,
    months: Array.from({ length: 12 }, (_, i) => {
      const [from, to] = [monthStart(now, 11 - i), monthStart(now, 10 - i)];
      return {
        label: from.toLocaleDateString("en-GB", { month: "short" }),
        count: battles.filter((b) => b.at >= from.getTime() && b.at < to.getTime()).length,
      };
    }),
    players: tally(battles, "player"),
    commanders: tally(battles, "commander"),
    rivalries: rivalries(battles),
    fun: rated.length ? rated.reduce((sum, b) => sum + b.fun!, 0) / rated.length : null,
    bestBattles: [...rated]
      .sort((a, b) => b.fun! - a.fun! || b.at - a.at)
      .slice(0, 3)
      .map((b) => ({
        at: b.at,
        title: b.title,
        commanders: b.seats
          .map((seat) => seat.commander)
          .filter(Boolean)
          .join(" · "),
        fun: b.fun!,
      })),
    moments: battles.flatMap((b) => b.moments.map((moment) => ({ ...moment, at: b.at }))),
  };
}

/** Most wins first, then the better rate; only players with a recorded result. */
export const podStandings = (stats: BattleStats): Standing[] =>
  stats.players
    .filter((row) => row.decided > 0)
    .sort(
      (a, b) =>
        b.wins - a.wins || b.wins / b.decided - a.wins / a.decided || a.name.localeCompare(b.name),
    );

export interface MonthRecap {
  label: string;
  stats: BattleStats;
  decksSaved: number;
}

/** One calendar month, `back` months before now. */
export function monthRecap(
  entries: readonly Battle[],
  members: readonly BattleMember[],
  savedAt: readonly number[],
  now: number,
  back: number,
): MonthRecap {
  const [from, to] = [monthStart(now, back), monthStart(now, back - 1)];
  const within = (at: number) => at >= from.getTime() && at < to.getTime();
  return {
    label: from.toLocaleDateString("en-GB", { month: "long", year: "numeric" }),
    stats: battleStats(
      entries.filter((entry) => within(entry.createdAt || 0)),
      members,
      now,
    ),
    decksSaved: savedAt.filter(within).length,
  };
}
