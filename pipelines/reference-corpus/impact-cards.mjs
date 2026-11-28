// Fits the default impact cards (src/data/impact-defaults.ts) from the reference decks: cards that are
// common in the 20 cEDH lists but nearly absent from tuned decks and precons, and are not Game Changers.
//
// The rule (Rev. 3.3, applied to the stored lists since 058): in at least 7 of the 20 cEDH lists, at most
// 2 of the 30 tuned lists and at most 1 Try-a-Deck precon; not a Game Changer, not banned, not a basic
// land; a land only when it is fast mana (Gemstone Caverns, City of Traitors). Ordered by how many cEDH
// lists play it, then by name.
//
// Pipelines never write src/, so this prints the list; impact-cards.test.mjs fails until the table in
// src/data/impact-defaults.ts equals it. Refitting moves Power for every deck holding a changed card: a
// deliberate /engine-change with a change doc.
//
// Usage: node pipelines/reference-corpus/impact-cards.mjs
import { readFileSync } from "node:fs";
import { buildLookupIndexes, matchDecklist } from "../../src/cards/lookup.ts";
import { parseDecklist } from "../../src/cards/parse-decklist.ts";
import { classifyCard } from "../../src/engine/classify.ts";
import { isMain } from "../lib/cli.mjs";
import { readReferenceDecks } from "./reference-decks.mjs";

export const IMPACT_MIN_CEDH = 7;
export const IMPACT_MAX_TUNED = 2;
export const IMPACT_MAX_PRECONS = 1;

/**
 * @param {{ cards: any[], samples: { source?: string, decklist: string }[],
 *   referenceDecks: { tier: string, decklist: string }[] }} input
 * @returns {{ name: string, cedh: number, tuned: number, precons: number }[]}
 */
export function fitImpactCards({ cards, samples, referenceDecks }) {
  const indexes = buildLookupIndexes(cards);
  /** @param {string} decklist */
  const names = (decklist) => {
    const { matched, notFound } = matchDecklist(parseDecklist(decklist).entries, cards, indexes);
    if (notFound.length) throw new Error(`Unknown cards: ${notFound.join(", ")}`);
    return new Set(matched.filter((m) => !m.card.b).map((m) => m.card.n));
  };
  const cedh = referenceDecks.filter((d) => d.tier === "c").map((d) => names(d.decklist));
  const tuned = referenceDecks.filter((d) => d.tier === "t").map((d) => names(d.decklist));
  const precons = samples.filter((s) => s.source === "precon").map((s) => names(s.decklist));
  if (cedh.length !== 20 || tuned.length !== 30 || precons.length < 150)
    throw new Error("Expected 20 cEDH lists, 30 tuned lists and 150+ precons.");
  const byName = new Map(cards.map((c) => [c.n, c]));
  /** @param {Set<string>[]} sets @param {string} name */
  const count = (sets, name) => sets.filter((s) => s.has(name)).length;
  return [...new Set(cedh.flatMap((s) => [...s]))]
    .filter((name) => {
      const card = byName.get(name);
      if (!card || card.g || card.b || /^Basic Land/.test(card.t)) return false;
      const traits = classifyCard(card);
      return !traits.isLand || traits.fastMana || traits.fastManaExtended;
    })
    .map((name) => ({
      name,
      cedh: count(cedh, name),
      tuned: count(tuned, name),
      precons: count(precons, name),
    }))
    .filter(
      (x) =>
        x.cedh >= IMPACT_MIN_CEDH && x.tuned <= IMPACT_MAX_TUNED && x.precons <= IMPACT_MAX_PRECONS,
    )
    .sort((a, b) => b.cedh - a.cedh || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

/** The pinned golden fixtures: the same inputs the test uses. */
export function fixtureInput() {
  const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
  return {
    cards: read("../../tests/golden/fixtures/cards.json"),
    samples: read("../../public/data/TRY_A_DECK_OPTIONS.json"),
    referenceDecks: readReferenceDecks(),
  };
}

if (isMain(import.meta.url)) {
  for (const x of fitImpactCards(fixtureInput())) {
    console.log(`  "${x.name}", // ${x.cedh}/20 cEDH, ${x.tuned}/30 tuned, ${x.precons} precons`);
  }
}
