// Copies the published card database (the `data` branch's cards.json, built weekly by Rebuild Card Database)
// into the committed fallback snapshot public/data/cards.json, with its manifest entry, so the golden fixtures
// can be re-pinned to it (`npm run golden:fixture`; db-codec.test.ts pins the two together). Run by the
// Card Database Fallback Refresh workflow, which pushes the result to wip/card-db-refresh for a session to take
// in. The file is copied byte for byte: it must match the SHA-256 and size in the published manifest and decode
// to a card database with Game Changers, or nothing is written.
//
// Usage: node pipelines/card-db/take-published-db.mjs <published-dir> <public-data-dir>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { decodeCardRecords } from "../../src/cards/db-codec.js";
import { isMain } from "../lib/cli.mjs";
import { datasetEntry } from "../lib/dataset-manifest.mjs";

/**
 * Validates the published cards.json against its manifest and copies it, with its manifest entry, into `toDir`.
 * @param {string} fromDir folder holding the published cards.json and manifest.json
 * @param {string} toDir the public/data folder whose cards.json and manifest entry are replaced
 * @returns {{ cards: number, gameChangers: number, version: string }}
 */
export function takePublishedCards(fromDir, toDir) {
  const contents = readFileSync(join(fromDir, "cards.json"), "utf8");
  const published = JSON.parse(readFileSync(join(fromDir, "manifest.json"), "utf8")).files?.[
    "cards.json"
  ];
  if (!published) throw new Error("The published manifest has no cards.json entry.");
  const actual = datasetEntry(contents, published.source, published.generatedAt);
  if (actual.sha256 !== published.sha256 || actual.bytes !== published.bytes)
    throw new Error("The published cards.json does not match its manifest entry.");
  const db = JSON.parse(gunzipSync(Buffer.from(JSON.parse(contents), "base64")).toString("utf8"));
  const cards = decodeCardRecords(db);
  const gameChangers = db.gc;
  if (cards.length < 1000 || !Array.isArray(gameChangers) || gameChangers.length === 0)
    throw new Error("The published cards.json does not decode to a full card database.");
  const manifestPath = join(toDir, "manifest.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  writeFileSync(join(toDir, "cards.json"), contents);
  manifest.files["cards.json"] = published;
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  return { cards: cards.length, gameChangers: gameChangers.length, version: published.version };
}

if (isMain(import.meta.url)) {
  const [fromDir, toDir] = process.argv.slice(2);
  if (!fromDir || !toDir)
    throw new Error("Usage: take-published-db.mjs <published-dir> <public-data-dir>");
  const r = takePublishedCards(fromDir, toDir);
  console.log(`Took cards.json ${r.version}: ${r.cards} cards, ${r.gameChangers} Game Changers.`);
}
