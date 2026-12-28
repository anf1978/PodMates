// Turns a decklist into a deck the matchup simulator can play (src/engine/matchup), with the same
// parsing, card matching, commander detection and combo detection as every other analysis.
import { parseDecklist } from "../cards/parse-decklist";
import { matchDecklist } from "../cards/lookup";
import { analyzeDeck, buildMatchDeck, parseCommanderField, type MatchDeck } from "../engine";
import type { AnalysisInput } from "./deck-analysis";

/** What a list holds once its cards are matched, however it was typed: each card's count and the commanders. */
function contents(raw: string, commander: string, input: AnalysisInput): string {
  const parsed = parseDecklist(raw);
  const { matched } = matchDecklist(parsed.entries, [...input.context.cards], input.indexes);
  if (!matched.length) return "";
  const counts = new Map<string, number>();
  for (const { qty, card } of matched) counts.set(card.n, (counts.get(card.n) ?? 0) + qty);
  const commanders = commander.trim()
    ? parseCommanderField(input.context, commander, matched)
    : input.detectCommander(matched, parsed.commanderNames);
  return JSON.stringify([[...counts].sort(), [...commanders].sort()]);
}

interface ListedDeck {
  list: string;
  commander: string;
}

/** The first of `decks` with exactly the same cards and commanders as `deck`. */
export function findSameDeck<T extends ListedDeck>(
  deck: ListedDeck,
  decks: readonly T[],
  input: AnalysisInput,
): T | null {
  const wanted = contents(deck.list, deck.commander, input);
  if (!wanted) return null;
  return decks.find((d) => contents(d.list, d.commander, input) === wanted) ?? null;
}

/** The playable deck, or null when nothing in the list matched a card. */
export function matchDeckFromList(
  raw: string,
  commanderOverride: string,
  name: string,
  input: AnalysisInput,
): MatchDeck | null {
  const parsed = parseDecklist(raw);
  if (!parsed.entries.length) return null;
  const { matched } = matchDecklist(parsed.entries, [...input.context.cards], input.indexes);
  if (!matched.length) return null;
  const commanders = commanderOverride?.trim()
    ? parseCommanderField(input.context, commanderOverride, matched)
    : input.detectCommander(matched, parsed.commanderNames);
  const agg = analyzeDeck(input.context, matched, commanders);
  const identity = new Set<string>();
  for (const name of commanders) {
    const card = matched.find((m) => m.card.n === name)?.card;
    for (const ch of card?.ci || "") identity.add(ch);
  }
  // No commander card in the list: the cards' own colours, as the analysis does.
  if (!identity.size)
    for (const { card } of matched)
      if (!/\bland\b/i.test(card.t || "")) for (const ch of card.ci || "") identity.add(ch);
  return buildMatchDeck(
    name,
    matched,
    commanders,
    [...identity].join(""),
    agg.detectedComboDetails,
  );
}
