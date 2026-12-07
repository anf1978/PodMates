// Setup needs (099): a Commander Spellbook combo whose prerequisites say "You have a way to gain life."
// needs the deck to do that too, with a card that is not one of the line's own pieces. The snapshot
// keeps those phrases (`q`, row[5]); `SETUP_NEEDS` (src/data/setup-needs.ts) says which rules text
// meets each. A phrase the table does not know is shown, never checked.
import { SETUP_NEEDS } from "../data/setup-needs.ts";
import type { CardRecord } from "../cards/tuple.ts";
import type { SpellbookIndex, SpellbookRow } from "./context.ts";
import type { SetupNeed } from "./types.ts";

/** A line whose known setup need nothing in the deck meets counts for this share of its reliability. */
export const UNMET_NEED_FACTOR = 0.5;

/** The deck's cards, outside `pieces`, whose rules text meets `need`, by name; null when the need is
 * not one PodMates checks. */
export function setupNeedCards(
  need: string,
  namesInDeck: ReadonlySet<string>,
  nameToCard: ReadonlyMap<string, Pick<CardRecord, "o">>,
  pieces: ReadonlySet<string>,
): string[] | null {
  const rule = SETUP_NEEDS[need];
  if (!rule) return null;
  return [...namesInDeck]
    .filter((n) => {
      if (pieces.has(n)) return false;
      const text = String(nameToCard.get(n)?.o || "");
      return rule.test(text.replace(/\bthis (?:creature|artifact|enchantment|permanent)\b/gi, "~"));
    })
    .sort();
}

/** The setup needs of a Spellbook row and what in the deck meets each; null for a row with none. */
export function lineSetupNeeds(
  index: SpellbookIndex,
  row: SpellbookRow,
  pieces: readonly string[],
  namesInDeck: ReadonlySet<string>,
  nameToCard: ReadonlyMap<string, Pick<CardRecord, "o">>,
): SetupNeed[] | null {
  const needs = row[5];
  if (!needs || !needs.length) return null;
  const own = new Set(pieces);
  return needs.map((q) => {
    const need = index.snap.q?.[q] || "";
    return { need, cards: setupNeedCards(need, namesInDeck, nameToCard, own) };
  });
}

/** True when some need PodMates checks has nothing in the deck to meet it. */
export function hasUnmetNeed(needs: readonly SetupNeed[] | null | undefined): boolean {
  return !!needs && needs.some((n) => n.cards !== null && n.cards.length === 0);
}
