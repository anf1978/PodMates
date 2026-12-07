// Regenerates pinned data from the published card DB and extracted Spellbook, then
// proves the subset produces the same complete analyses as the full databases.
//
// `--add <cards.json>` (used by the precon importer): take cards from that newer card DB, but keep
// every card already pinned exactly as pinned, so existing samples analyse exactly as before and
// only newly added samples bring new cards. Parity is checked against that same overlaid DB.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { decodeCardDatabase } from "../../src/cards/db-codec.js";
import { HARD_COMBOS } from "../../src/data/combos.ts";
import { readReferenceDecks } from "../../pipelines/reference-corpus/reference-decks.mjs";
import { createHarness, decodeSpellbook, fixtureUrl, readDataset, readFixture } from "./harness.ts";

const addFrom = process.argv.includes("--add")
  ? process.argv[process.argv.indexOf("--add") + 1]
  : null;
const cards = addFrom
  ? overlayPinned(await decodeCardDatabase(JSON.parse(readFileSync(addFrom, "utf8"))))
  : await decodeCardDatabase(readDataset("cards"));

/** The newer DB with each already-pinned card replaced by its pinned version (and pinned cards
 * the newer DB lacks kept), so pinned samples cannot change. */
function overlayPinned(newer) {
  const pinned = new Map(readFixture("cards.json").map((card) => [card.n, card]));
  const merged = newer.map((card) => pinned.get(card.n) || card);
  const names = new Set(newer.map((card) => card.n));
  for (const [name, card] of pinned) if (!names.has(name)) merged.push(card);
  return merged;
}
const spellbook = decodeSpellbook();
const winRates = readFixture("winrates.json");
const full = createHarness(cards, spellbook, winRates);
// The Try-a-Deck samples plus the tuned and cEDH reference decks (054), which the reference-set
// builder scores from these same fixtures.
const decks = [...full.samples, ...readReferenceDecks()];
const deckNames = decks.map(
  (sample) =>
    new Set(
      full
        .matchSample(sample)
        .matched.filter((m) => !m.card.b)
        .map((m) => m.card.n),
    ),
);
const needed = new Set();
for (const sample of decks) {
  const match = full.matchSample(sample);
  assert.deepEqual(Array.from(match.notFound), [], `Unmatched cards in ${sample.key}`);
  for (const m of match.matched) needed.add(m.card.n);
  for (const commander of match.commanders) {
    const card = full.cards.find((c) => c.n === commander);
    if (card) needed.add(card.n);
  }
}

// Keep complete AND one-card-away rows. Preserve row/name/outcome order because
// the engine uses insertion order to break ties between equally ranked combos.
const rows = spellbook.c.filter((row) => {
  const names = row[0].map((i) => spellbook.n[i]);
  return deckNames.some((deck) => names.filter((name) => !deck.has(name)).length <= 1);
});
for (const row of rows) for (const i of row[0]) needed.add(spellbook.n[i]);
for (const combo of HARD_COMBOS) {
  if (
    deckNames.some((deck) => combo.s.filter((slot) => !slot.some((n) => deck.has(n))).length <= 1)
  ) {
    for (const slot of combo.s) for (const name of slot) needed.add(name);
  }
}

// Fill-in pieces (097) the kept rows need, with every card that fills them. Where a deck holds all of a
// row's named cards, the one-card-away list suggests the cheapest cards that fill its piece, so those
// pieces' cards are pinned too.
const usedTemplates = [...new Set(rows.flatMap((row) => row[4] || []))].sort((a, b) => a - b);
const templateMap = new Map(usedTemplates.map((old, i) => [old, i]));
const suggested = new Set(
  rows
    .filter(
      (row) => row[4] && deckNames.some((deck) => row[0].every((i) => deck.has(spellbook.n[i]))),
    )
    .flatMap((row) => row[4]),
);
for (const t of suggested) for (const i of spellbook.t[t][1]) needed.add(spellbook.n[i]);
const usedNames = new Set([
  ...rows.flatMap((row) => row[0]),
  ...usedTemplates.flatMap((t) => spellbook.t[t][1]),
]);
const usedOutcomes = new Set(rows.map((row) => row[2]));
const nameIndices = [...usedNames].sort((a, b) => a - b);
const outcomeIndices = [...usedOutcomes].sort((a, b) => a - b);
const nameMap = new Map(nameIndices.map((old, i) => [old, i]));
const outcomeMap = new Map(outcomeIndices.map((old, i) => [old, i]));
const pinnedSpellbook = {
  ...spellbook,
  n: nameIndices.map((i) => spellbook.n[i]),
  o: outcomeIndices.map((i) => spellbook.o[i]),
  ...(usedTemplates.length
    ? {
        t: usedTemplates.map((t) => [
          spellbook.t[t][0],
          spellbook.t[t][1].map((i) => nameMap.get(i)),
        ]),
      }
    : { t: undefined }),
  // Setup needs (`q`, row[5]) keep their indexes: the whole list is pinned.
  c: rows.map(([names, code, outcome, popularity, templates, needs]) => {
    const row = [names.map((i) => nameMap.get(i)), code, outcomeMap.get(outcome), popularity];
    if (templates || needs) row.push(templates ? templates.map((t) => templateMap.get(t)) : null);
    if (needs) row.push(needs);
    return row;
  }),
};
// With --add, the pinned cards stay first and in their order (tests digest the original 7621), and
// cards new to the pin are appended.
const previous = addFrom ? readFixture("cards.json") : [];
const previousNames = new Set(previous.map((card) => card.n));
const pinnedCards = [
  ...previous,
  ...cards.filter((card) => needed.has(card.n) && !previousNames.has(card.n)),
];
const pinned = createHarness(pinnedCards, pinnedSpellbook, winRates);
for (const sample of decks) {
  assert.equal(
    JSON.stringify(pinned.analyzeSample(sample)),
    JSON.stringify(full.analyzeSample(sample)),
    `Fixture changes analysis for ${sample.key}`,
  );
}

mkdirSync(fixtureUrl, { recursive: true });
for (const [file, value] of [
  ["cards.json", pinnedCards],
  ["spellbook.json", pinnedSpellbook],
]) {
  writeFileSync(new URL(file, fixtureUrl), JSON.stringify(value) + "\n");
}
console.log(
  `Pinned ${pinnedCards.length}/${cards.length} cards and ${rows.length}/${spellbook.c.length} Spellbook rows for ${decks.length} decks; full-data parity verified.`,
);
