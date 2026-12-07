// Showcase decks for Try a Deck (093): intrinsically interesting lists (a tournament winner, a combo
// reference) kept as source here and written into the generated TRY_A_DECK_OPTIONS.json.
// Usage: node pipelines/showcase-decks/add-showcase-decks.mjs
// Each entry in showcase-decks.json plus its decks/<list> file becomes (or replaces) one sample with
// `source: "curated"` and `showcase: true`; `addedAt` announces it in the bell for 30 days (036).
// `provenance` stays here and is not published.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { updateManifest, writeDeckMetadata } from "../lib/dataset-manifest.mjs";
import { isMain } from "../lib/cli.mjs";

const here = new URL("./", import.meta.url);

/**
 * @typedef {{ key: string, flavorName: string, style: string, archetype: string, commander: string,
 *   tagline: string, addedAt: string, list: string, provenance: string }} ShowcaseEntry
 */

/** The showcase samples, in file order, as Try a Deck stores them. */
export function readShowcaseDecks() {
  /** @type {ShowcaseEntry[]} */
  const entries = JSON.parse(readFileSync(new URL("showcase-decks.json", here), "utf8"));
  return entries.map(({ list, provenance: _provenance, ...entry }) => {
    const decklist = readFileSync(new URL(`decks/${list}`, here), "utf8").trim();
    const total = decklist
      .split("\n")
      .reduce((sum, line) => sum + (Number(line.match(/^(\d+)\s/)?.[1]) || 0), 0);
    if (total !== 100) throw new Error(`${entry.key}: ${total} cards, expected 100`);
    return { ...entry, source: "curated", showcase: true, decklist };
  });
}

/**
 * `samples` with every showcase deck in place: an existing sample with the same key is replaced
 * where it stands, a new one is appended.
 * @param {Array<{ key: string }>} samples
 * @param {Array<{ key: string }>} showcase
 */
export function mergeShowcase(samples, showcase) {
  const byKey = new Map(showcase.map((deck) => [deck.key, deck]));
  const merged = samples.map((sample) => byKey.get(sample.key) || sample);
  const present = new Set(samples.map((sample) => sample.key));
  return [...merged, ...showcase.filter((deck) => !present.has(deck.key))];
}

function main() {
  const dataDir = fileURLToPath(new URL("../../public/data/", import.meta.url));
  const path = `${dataDir}TRY_A_DECK_OPTIONS.json`;
  const samples = JSON.parse(readFileSync(path, "utf8"));
  writeFileSync(path, JSON.stringify(mergeShowcase(samples, readShowcaseDecks())) + "\n");
  writeDeckMetadata(dataDir);
  updateManifest(
    dataDir,
    ["TRY_A_DECK_OPTIONS", "TRY_A_DECK_METADATA"],
    "pipelines/showcase-decks/add-showcase-decks.mjs",
  );
  console.log("Showcase decks written to TRY_A_DECK_OPTIONS.json");
}

if (isMain(import.meta.url)) main();
