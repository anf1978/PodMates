// Splits the published card database into the two files the page loads (119, ADR 0011):
//   cards-core.json — every card field except Oracle text: names, types, costs, colours, mana value, flags. The
//                     page loads it first; card search needs nothing else.
//   cards-text.json — the Oracle text of each card's faces, in the same card order. Loaded at the same time,
//                     and merged into the cards before anything is charted.
// Both are gzip/base64 strings like cards.json, which stays published for pages cached before the split. The split
// is derived when the site is built or assembled (vite.config.js, assemble-datasets.mjs), never committed.
import { gunzipSync, gzipSync } from "node:zlib";
import { cardColumns, cardTuples } from "../../src/cards/db-codec.js";
import { datasetEntry } from "./dataset-manifest.mjs";

/** Tuple positions of the front and back Oracle text (src/cards/tuple.ts: `o` and `ob`). */
const TEXT = 2;
const BACK_TEXT = 14;

const pack = (value) =>
  JSON.stringify(gzipSync(JSON.stringify(value), { level: 9 }).toString("base64")) + "\n";

/**
 * The two split files' contents from the contents of cards.json.
 * @param {string} cardsContents cards.json as published (a JSON string holding gzip/base64)
 * @returns {{ core: string, text: string }}
 */
export function splitCardContents(cardsContents) {
  const payload = JSON.parse(
    gunzipSync(Buffer.from(JSON.parse(cardsContents), "base64")).toString("utf8"),
  );
  const cols = cardColumns(cardTuples(payload));
  const count = cols[0].length;
  const names = cols[0];
  const coreCols = cols.map((col, field) =>
    field === TEXT || field === BACK_TEXT ? new Array(count).fill("") : col,
  );
  const rest = { ...payload };
  delete rest.cards;
  delete rest.cols;
  return {
    core: pack({ ...rest, v: 2, cols: coreCols, textSplit: true }),
    text: pack({
      v: 1,
      count,
      // Three names pin the card order, so a core and a text file from different builds never merge.
      check: [names[0], names[Math.floor(count / 2)], names[count - 1]],
      o: cols[TEXT],
      ob: cols[BACK_TEXT] ?? new Array(count).fill(null),
    }),
  };
}

/**
 * Adds cards-core.json and cards-text.json, and their manifest entries, derived from the cards.json entry.
 * @param {Record<string, string>} files file name → contents; must hold cards.json
 * @param {{ files: Record<string, { generatedAt: string, version: string }> }} manifest updated in place
 */
export function addSplitCardFiles(files, manifest) {
  const cards = files["cards.json"];
  const entry = manifest.files["cards.json"];
  if (!cards || !entry) throw new Error("cards.json is needed to split the card database");
  const { core, text } = splitCardContents(cards);
  const source = `Split from cards.json ${entry.version}`;
  files["cards-core.json"] = core;
  files["cards-text.json"] = text;
  manifest.files["cards-core.json"] = datasetEntry(core, source, entry.generatedAt);
  manifest.files["cards-text.json"] = datasetEntry(text, source, entry.generatedAt);
  return files;
}
