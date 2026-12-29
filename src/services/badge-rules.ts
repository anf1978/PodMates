// Which badges a player's battles, decks and pods earn them, and how far along the others are. Pure: badges.ts
// reads the facts. A missing kind of fact means it could not be read now, so its badges are left alone.
import { BADGES, type BadgeId } from "../ui/badge-model.ts";
import type { ChronicleDoc } from "./cloud/types.ts";

export interface BattleFact {
  at: number;
  /** Everyone at the table but me; `player` is null for a seat nobody can be matched to. */
  others: { player: string | null; spark: number | null }[];
  commander: string;
  spark: number | null;
  /** Null when nobody recorded the result. */
  result: "won" | "lost" | "draw" | null;
  rated: boolean;
  moment: boolean;
}

export interface DeckFact {
  spark: number;
  speed: number;
  consistency: number;
  versatility: number;
  venom: number;
  bracket: string;
  combo: boolean;
  colors: string;
  /** Different nonland cards. */
  cards: readonly string[];
  lands: number;
}

export interface BadgeFacts {
  battles?: readonly BattleFact[];
  /** How many decks are saved; `decks` holds the ones that could be analysed. */
  deckCount?: number;
  decks?: readonly DeckFact[];
  craft?: { changes: number; primers: number; notes: number };
  /** When I joined each pod. */
  joined?: readonly number[];
  hosted?: readonly number[];
  avatar?: boolean;
}

/** `have` out of the badge's need, and when it was reached (0: only known to be so now). */
export interface Reached {
  have: number;
  at: number;
}
export type Progress = Partial<Record<BadgeId, Reached>>;

const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
const spark = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

/**
 * One Chronicles entry from my side, or null when I didn't play or nobody else did. Older entries hold only
 * names; `myName` is what this pod calls me, or "" when two members share it.
 */
export function readBattle(
  entry: Pick<ChronicleDoc, "decks" | "createdAt" | "feedbackResponses" | "winnerDeck">,
  uid: string,
  myName: string,
): BattleFact | null {
  const seats = (Array.isArray(entry.decks) ? entry.decks : []).map((value) => {
    const deck = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
    const [account, name] = [text(deck.uid), text(deck.player)];
    return {
      mine: account ? account === uid : Boolean(name) && name === myName,
      player: account || (name ? `name:${name}` : null),
      commander: text(deck.commander),
      spark: spark(deck.spark),
    };
  });
  const others = seats.filter((seat) => !seat.mine);
  const winner = typeof entry.winnerDeck === "number" ? entry.winnerDeck : null;
  const me = seats.find((seat, i) => seat.mine && i === winner) ?? seats.find((seat) => seat.mine);
  if (!me || !others.length) return null;
  const mine = (Array.isArray(entry.feedbackResponses) ? entry.feedbackResponses : []).filter(
    (response) => response?.uid === uid,
  );
  return {
    at: entry.createdAt || 0,
    others: others.map((seat) => ({ player: seat.player, spark: seat.spark })),
    commander: me.commander,
    spark: me.spark,
    result: winner === null ? null : winner < 0 ? "draw" : seats[winner]?.mine ? "won" : "lost",
    rated: mine.length > 0,
    moment: mine.some((response) => text(response.bestMoment)),
  };
}

const day = (at: number): string => new Date(at).toDateString();
const month = (at: number): string => {
  const date = new Date(at);
  return `${date.getFullYear()}-${date.getMonth()}`;
};
const NOT_PETS = new Set(["Sol Ring", "Arcane Signet"]);
const NEED = new Map(BADGES.map((badge) => [badge.id, badge.need]));

function battleProgress(all: readonly BattleFact[], set: (id: BadgeId, times: number[]) => void) {
  const battles = [...all].sort((a, b) => a.at - b.at);
  const when = (list: readonly BattleFact[]) => list.map((battle) => battle.at);
  /** When each new value first turned up. */
  const firsts = (list: readonly BattleFact[], value: (battle: BattleFact) => string) => {
    const seen = new Map<string, number>();
    for (const battle of list) {
      const key = value(battle);
      if (key && !seen.has(key)) seen.set(key, battle.at);
    }
    return [...seen.values()];
  };
  /** The best group of battles sharing a key: the first to be long enough, or else the longest. */
  const best = (groups: Iterable<number[]>, need: number) => {
    const sorted = [...groups].sort((a, b) => b.length - a.length);
    const enough = sorted.filter((group) => group.length >= need);
    return enough.sort((a, b) => a[need - 1]! - b[need - 1]!)[0] ?? sorted[0] ?? [];
  };
  const streaks = (list: readonly BattleFact[], keeps: (battle: BattleFact) => boolean) => {
    const runs: number[][] = [[]];
    for (const battle of list)
      if (keeps(battle)) runs.at(-1)!.push(battle.at);
      else runs.push([]);
    return runs;
  };
  const grouped = (pairs: Iterable<readonly [string, number]>) => {
    const groups = new Map<string, number[]>();
    for (const [key, at] of pairs) groups.set(key, [...(groups.get(key) || []), at]);
    return groups.values();
  };

  const played = when(battles);
  for (const id of ["dungeon", "regular", "veteran", "infinity"] as const) set(id, played);
  set("full-house", when(battles.filter((battle) => battle.others.length >= 5)));
  set("one-more", best(grouped(played.map((at) => [day(at), at] as const)), 3));
  set(
    "year-rounder",
    firsts(battles, (battle) => month(battle.at)),
  );
  set("critic", when(battles.filter((battle) => battle.rated)));
  set("storyteller", when(battles.filter((battle) => battle.moment)));

  const decided = battles.filter((battle) => battle.result);
  const wins = decided.filter((battle) => battle.result === "won");
  const won = when(wins);
  for (const id of ["mise", "double-figures", "big-game", "doctor"] as const) set(id, won);
  const winning = streaks(decided, (battle) => battle.result === "won");
  set("hat-trick", best(winning, 3));
  set("high-five", best(winning, 5));
  set(
    "still-standing",
    best(
      streaks(decided, (battle) => battle.result !== "won"),
      10,
    ),
  );
  set("honours-even", when(decided.filter((battle) => battle.result === "draw")));
  const against = (battle: BattleFact, test: (theirs: number, mine: number) => boolean) =>
    battle.spark === null
      ? []
      : battle.others.map(({ spark: s }) => s !== null && test(s, battle.spark!));
  set(
    "underdog",
    when(
      wins.filter((battle) => {
        const higher = against(battle, (theirs, mine) => theirs > mine);
        return higher.length > 0 && higher.every(Boolean);
      }),
    ),
  );
  set(
    "giant-slayer",
    when(wins.filter((b) => against(b, (theirs, mine) => theirs - mine >= 2).some(Boolean))),
  );
  set(
    "quick-change",
    firsts(wins, (battle) => battle.commander),
  );
  const beaten = wins.flatMap((battle) =>
    [...new Set(battle.others.map((other) => other.player))].flatMap((player) =>
      player ? [[player, battle.at] as const] : [],
    ),
  );
  set("nemesis", best(grouped(beaten), 5));
}

function deckProgress(decks: readonly DeckFact[], set: (id: BadgeId, have: number) => void) {
  const top = (value: (deck: DeckFact) => number) => Math.max(0, ...decks.map(value));
  set("full-spectrum", new Set(decks.flatMap((deck) => [...deck.colors])).size);
  set("bracket-hopper", new Set(decks.map((deck) => deck.bracket).filter(Boolean)).size);
  set("combo-player", decks.filter((deck) => deck.combo).length);
  set(
    "grinder",
    top((deck) => deck.spark),
  );
  set(
    "turbo",
    top((deck) => deck.speed),
  );
  set(
    "toxic",
    top((deck) => deck.venom),
  );
  set(
    "clockwork",
    top((deck) => deck.consistency),
  );
  set(
    "swiss-army",
    top((deck) => deck.versatility),
  );
  set(
    "landlord",
    top((deck) => deck.lands),
  );
  const uses = new Map<string, number>();
  for (const card of decks.flatMap((deck) => [...new Set(deck.cards)]))
    if (!NOT_PETS.has(card)) uses.set(card, (uses.get(card) || 0) + 1);
  set("pet-card", Math.max(0, ...uses.values()));
}

/** How far along every badge these facts say something about is. */
export function badgeProgress(facts: BadgeFacts): Progress {
  const out: Progress = {};
  const count = (id: BadgeId, have: number) => {
    out[id] = { have, at: 0 };
  };
  const dated = (id: BadgeId, times: readonly number[]) => {
    out[id] = { have: times.length, at: times[NEED.get(id)! - 1] || 0 };
  };
  if (facts.battles) battleProgress(facts.battles, dated);
  if (facts.deckCount !== undefined)
    for (const id of ["first-brew", "collector", "hoarder"] as const) count(id, facts.deckCount);
  if (facts.decks) deckProgress(facts.decks, count);
  if (facts.craft) {
    count("tinkerer", facts.craft.changes);
    count("mad-scientist", facts.craft.changes);
    count("author", facts.craft.primers);
    count("annotator", facts.craft.notes);
  }
  const inOrder = (times: readonly number[]) => [...times].sort((a, b) => a - b);
  if (facts.joined) dated("one-of-us", inOrder(facts.joined));
  if (facts.avatar !== undefined) count("portrait", facts.avatar ? 1 : 0);
  if (facts.hosted)
    for (const id of ["emcee", "party-house"] as const) dated(id, inOrder(facts.hosted));
  return out;
}

export const isReached = (id: BadgeId, progress: Progress): boolean =>
  (progress[id]?.have ?? 0) >= NEED.get(id)!;
