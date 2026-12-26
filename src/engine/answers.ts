// Blind spots (126): which kinds of problem a deck's cards can answer, read from Oracle text, and how likely one
// of those answers has been drawn by turn 8. Display only: nothing here feeds a score. "Answer" means any way to
// deal with an opponent's card: destroy, exile, damage, shrink, bounce, tuck, steal, force a sacrifice, neutralise.
import type { CardRecord } from "../cards/tuple.ts";
import { classifyCard } from "./classify.ts";
import { withoutReminders } from "./extra-turn-text.ts";
import type { DeckEntry } from "./types.ts";

export const ANSWER_KINDS = [
  "creature",
  "board",
  "artifact",
  "enchantment",
  "planeswalker",
  "graveyard",
  "stack",
] as const;
export type AnswerKind = (typeof ANSWER_KINDS)[number];

const PERMANENTS = ["creature", "artifact", "enchantment", "planeswalker"] as const;

/** Verbs that remove or take what follows "target", "all" or "each". */
const REMOVES =
  /\b(?:destroys?|exiles?|gains? control of|returns?|puts?|shuffles?|owner of|controller of) (?:up to (?:\w+) |any number of |x )?(?:other |another )?(target|all|each)\b ?([^.]*)/g;
const DAMAGES =
  /\bdamage[^.]*? (?:to|among) (?:up to \w+ |any number of |one, two, or three )?(any (?:other )?target|(?:other |another )?targets?|each)\b ?([^.]*)/g;
const FIGHTS = /\bfights? (?:up to \w+ )?(?:another |other )?target ([^.]*)/g;
const SACRIFICES =
  /\b(?:opponents?|target player|each player|each other player|that player|defending player)\b[^.]*? sacrifices? ([^.]*)/g;
const SHRINKS =
  /\b(target|all|each|enchanted|creatures your opponents control|other)\b([^.]*?) gets? [+-][\dx]+\/-(?!0)[\dx]+/g;
const NEUTRALISED =
  /can't attack or block|can't attack, block|loses all (?:other )?abilities|you control enchanted|activated abilities can't be activated|doesn't untap/;

/** The object of a verb, cut where the sentence moves on to something else. */
const objectOf = (text: string) =>
  text.split(
    / (?:from|with|unless|if|until|then|that|where|and (?!target|enchantment|artifact|creature|planeswalker|all |\/)|to its|to their|into|on the|on top|equal)\b/,
  )[0] as string;

/** The permanent types an object names. "Nonland permanent" is all of them; "noncreature" takes one away. */
function permanentsIn(object: string): AnswerKind[] {
  if (/\bcards?\b|\byou control\b|\b(?:you|they) own\b|\bspells?\b/.test(object)) return [];
  const named = object.replace(/\bnon-?\w+,?/g, " ");
  if (/\bpermanents?\b/.test(named))
    return PERMANENTS.filter((kind) => !object.includes(`non${kind}`));
  return PERMANENTS.filter((kind) => new RegExp(`\\b${kind}s?\\b`).test(named));
}

function graveyardAnswer(sentence: string): boolean {
  if (!sentence.includes("graveyard")) return false;
  // Living Death: everyone's own graveyard comes back.
  if (/from their graveyard[^.]*onto the battlefield/.test(sentence)) return false;
  if (
    /\bexiles? (?:all |target |each )?(?:player's|opponent's|opponents'|players'|graveyards?)[^.]*/.test(
      sentence,
    )
  )
    return true;
  if (/\bexiles?\b[^.]*\bcards?\b[^.]*\bfrom\b[^.]*\bgraveyards?\b/.test(sentence))
    return !/from your graveyard/.test(sentence);
  if (/would be put into (?:a|an opponent's|their|any) graveyard[^.]*exile/.test(sentence))
    return !/\b(?:this|that) (?:creature|spell|card|permanent) would|you control would/.test(
      sentence,
    );
  if (
    /shuffles? their graveyard|cards in graveyards (?:lose|can't|and libraries can't)/.test(
      sentence,
    )
  )
    return true;
  return /can't cast spells from graveyards/.test(sentence);
}

/** Everything one card can answer. */
export function cardAnswers(card: CardRecord): AnswerKind[] {
  const text = withoutReminders((card.o || "").toLowerCase());
  const type = (card.t || "").toLowerCase();
  const found = new Set<AnswerKind>();
  const add = (kinds: readonly AnswerKind[], mass = false) => {
    for (const kind of kinds) found.add(kind);
    if (mass && kinds.includes("creature")) found.add("board");
  };
  const overload = /^overload \{/m.test(text);
  for (const sentence of text.split(/[.\n•]/)) {
    for (const m of sentence.matchAll(REMOVES)) {
      const [whole, reach, rest] = m as unknown as [string, string, string];
      // "Put a counter on each creature" and "return it to the battlefield" are not answers.
      if (/^(?:puts?|shuffles?)/.test(whole) && !/library|libraries|hand/.test(rest)) continue;
      add(permanentsIn(objectOf(rest)), reach !== "target" || overload);
    }
    for (const m of sentence.matchAll(DAMAGES)) {
      const [, reach, rest] = m as unknown as [string, string, string];
      if (reach.startsWith("any") || /^targets?$/.test(reach + rest.trim()))
        add(["creature", "planeswalker"]);
      else add(permanentsIn(objectOf(rest)), reach === "each" || overload);
    }
    for (const m of sentence.matchAll(FIGHTS)) add(permanentsIn(objectOf(m[1] as string)));
    for (const m of sentence.matchAll(SACRIFICES)) {
      const object = objectOf(m[1] as string);
      add(permanentsIn(object), /^all\b|the rest/.test(object));
    }
    for (const m of sentence.matchAll(SHRINKS)) {
      const [, reach, rest] = m as unknown as [string, string, string];
      if (/you control/.test(rest) || !/creature/.test(reach + rest)) continue;
      add(["creature"], !/^(?:target|enchanted)$/.test(reach));
    }
    const muted = /target ([^.]*?) loses all (?:other )?abilities/.exec(sentence);
    if (muted) add(permanentsIn(objectOf(muted[1] as string)));
    if (graveyardAnswer(sentence)) found.add("graveyard");
    if (
      /(?:exile|return) target [^.]*\bspell\b/.test(sentence) ||
      /(?:change the target|choose new targets for|changes? the targets?)[^.]*target [^.]*(?:spell|ability)/.test(
        sentence,
      )
    )
      found.add("stack");
  }
  if (type.includes("aura") && NEUTRALISED.test(text)) {
    const enchants = /^enchant ([^\n]*)/m.exec(text);
    if (enchants) add(permanentsIn(enchants[1] as string));
  }
  if (classifyCard(card).counterMagic && !/\bspells? you control\b/.test(text)) found.add("stack");
  return ANSWER_KINDS.filter((kind) => found.has(kind));
}

/** Cards seen by turn 8 of a multiplayer game: seven, then a draw every turn. */
export const CARDS_BY_TURN_8 = 15;
/** Below this chance of having drawn one by turn 8, the deck's answers count as thin. */
export const THIN_CHANCE = 0.45;

/** Copies the median precon runs; pinned by tests/golden/answers.test.ts. */
export const PRECON_TYPICAL_ANSWERS: Readonly<Record<AnswerKind, number>> = {
  creature: 10,
  board: 3,
  artifact: 4,
  enchantment: 4,
  planeswalker: 3,
  graveyard: 1,
  stack: 0,
};

export interface AnswerCoverage {
  kind: AnswerKind;
  /** Copies in the library that answer it. */
  count: number;
  cards: string[];
  /** A commander that answers it is there every game. */
  commander: string | null;
  /** Chance of at least one among the first CARDS_BY_TURN_8 cards. */
  chance: number;
  level: "none" | "thin" | "covered";
}

/** Chance of at least one of `hits` cards among `seen` drawn from `size`. */
export function drawChance(hits: number, size: number, seen: number = CARDS_BY_TURN_8): number {
  let miss = 1;
  for (let i = 0; i < Math.min(seen, size); i++)
    miss *= Math.max(0, size - hits - i) / Math.max(1, size - i);
  return 1 - miss;
}

/** One row per kind of problem, in ANSWER_KINDS order. Banned cards are left out, as in every score. */
export function readAnswers(
  matched: readonly DeckEntry[],
  commanders: readonly string[],
): AnswerCoverage[] {
  const playable = matched.filter((m) => !m.card.b);
  const library = playable.filter((m) => !commanders.includes(m.card.n));
  const size = library.reduce((sum, m) => sum + m.qty, 0);
  const read = playable.map((entry) => ({ entry, kinds: cardAnswers(entry.card) }));
  return ANSWER_KINDS.map((kind) => {
    const hits = read.filter((r) => r.kinds.includes(kind)).map((r) => r.entry);
    const inLibrary = hits.filter((m) => !commanders.includes(m.card.n));
    const count = inLibrary.reduce((sum, m) => sum + m.qty, 0);
    const commander = hits.find((m) => commanders.includes(m.card.n))?.card.n ?? null;
    const chance = drawChance(count, size);
    const level = commander || chance >= THIN_CHANCE ? "covered" : count ? "thin" : "none";
    return { kind, count, cards: inLibrary.map((m) => m.card.n), commander, chance, level };
  });
}
