// Venom's wider reach (128): cards that hurt opponents' plans but that the removal, counterspell, wipe, stax and
// discard tags miss. Each card has one kind, its strongest, and a weight against a plain removal spell.
import type { CardRecord } from "../cards/tuple.ts";
import { cardAnswers } from "./answers.ts";
import { withoutReminders } from "./extra-turn-text.ts";

/**
 * Damage, sacrifice and theft deal with a card for good. Bounce and until-end-of-turn theft buy time, goad only
 * points a creature elsewhere, and graveyard hate does nothing against most decks.
 */
export const REACH_WEIGHTS = {
  theft: 1,
  sacrifice: 1,
  damage: 1,
  bounce: 0.7,
  borrow: 0.7,
  goad: 0.5,
  graveyard: 0.5,
} as const;
export type ReachKind = keyof typeof REACH_WEIGHTS;

const THEFT =
  /\bgains? control of (?:up to \w+ |any number of )?(?:another )?(?:target|all|each|that)\b([^.]*)/g;
const SACRIFICE =
  /\b(?:each opponent|an opponent|opponents|target opponent|target player|each player|each other player|that player|defending player)\b[^.,]*? sacrifices? ([^.]*)/g;
const DAMAGE =
  /\bdamage\b[^.]*? (?:to|among) (?:[\w, ]*?)?(?:any (?:other )?target|targets?\b|each creature)/;
const BOUNCE =
  /\breturns? (?:up to \w+ |any number of |x )?(?:other |another )?(?:target|all|each)\b([^.]*?) to (?:its|their) owners?'s? hands?/g;
const PERMANENT = /\b(?:creature|artifact|enchantment|planeswalker|permanent|spell)s?\b/;
const OWN = /\b(?:you control|you own|they own)\b|\bcards?\b/;

/** What an uncounted card does to opponents, or null. */
export function reachKind(card: CardRecord): ReachKind | null {
  const text = withoutReminders((card.o || "").toLowerCase());
  const hits = (pattern: RegExp) =>
    [...text.matchAll(pattern)].some((m) => PERMANENT.test(m[1] || "") && !OWN.test(m[1] || ""));
  const answers = cardAnswers(card);
  if (hits(THEFT)) return /until end of turn/.test(text) ? "borrow" : "theft";
  if (hits(SACRIFICE)) return "sacrifice";
  if (answers.includes("creature") && DAMAGE.test(text)) return "damage";
  if (hits(BOUNCE)) return "bounce";
  if (/\bgoad(?:s|ed)?\b(?! creatures? you control)/.test(text)) return "goad";
  if (answers.includes("graveyard")) return "graveyard";
  return null;
}
