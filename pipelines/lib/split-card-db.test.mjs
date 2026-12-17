import { gunzipSync, gzipSync } from "node:zlib";
import { expect, it } from "vitest";
import { applyCardText, decodeCardRecords } from "../../src/cards/db-codec.js";
import { cardColumns } from "../../src/cards/db-codec.js";
import { datasetEntry } from "./dataset-manifest.mjs";
import { addSplitCardFiles, splitCardContents } from "./split-card-db.mjs";

/** @param {string} name @param {string} text @param {string} back */
const tuple = (name, text, back) => [
  name,
  "Sorcery",
  text,
  "{1}{U}",
  "U",
  2,
  "U1",
  "rare",
  "",
  false,
  "",
  "",
  false,
  "",
  back,
  back ? "Sorcery" : "",
];
const rows = [
  tuple("Time Warp", "Target player takes an extra turn after this one.", ""),
  tuple("Brazen Borrower // Petty Theft", "Flash\nFlying", "Return target nonland permanent."),
  tuple("Opt", "Scry 1.\nDraw a card.", ""),
];
const cards = (/** @type {object} */ payload) =>
  JSON.stringify(gzipSync(JSON.stringify(payload)).toString("base64")) + "\n";
/** @param {string} contents */
const unpack = (contents) =>
  JSON.parse(gunzipSync(Buffer.from(JSON.parse(contents), "base64")).toString("utf8"));

it("keeps every field but the Oracle text in the core file, in the same card order", () => {
  const { core, text } = splitCardContents(
    cards({ v: 2, cols: cardColumns(rows), gc: ["Opt"], banned: [] }),
  );
  const corePayload = unpack(core);
  expect(corePayload.textSplit).toBe(true);
  expect(corePayload.gc).toEqual(["Opt"]);
  expect(corePayload.cols[0]).toEqual(["Time Warp", "Brazen Borrower // Petty Theft", "Opt"]);
  expect(corePayload.cols[2]).toEqual(["", "", ""]);
  expect(corePayload.cols[14]).toEqual(["", "", ""]);
  expect(corePayload.cols[3]).toEqual(["{1}{U}", "{1}{U}", "{1}{U}"]);
  const textPayload = unpack(text);
  expect(textPayload.count).toBe(3);
  expect(textPayload.check).toEqual(["Time Warp", "Brazen Borrower // Petty Theft", "Opt"]);
});

it("merges back into exactly the records the whole file gives (rows or columns)", () => {
  for (const payload of [
    { cards: rows, gc: [], banned: ["Opt"] },
    { v: 2, cols: cardColumns(rows), gc: [], banned: ["Opt"] },
  ]) {
    const { core, text } = splitCardContents(cards(payload));
    const merged = decodeCardRecords(unpack(core));
    applyCardText(merged, unpack(text));
    expect(merged).toEqual(decodeCardRecords(payload));
  }
});

it("refuses text from another card list", () => {
  const { text } = splitCardContents(cards({ cards: rows, gc: [], banned: [] }));
  const other = decodeCardRecords({ cards: [rows[2], rows[1], rows[0]], gc: [], banned: [] });
  expect(() => applyCardText(other, unpack(text))).toThrow(/does not match/);
  expect(() => applyCardText(other.slice(1), unpack(text))).toThrow(/does not match/);
});

it("adds both files and their manifest entries from the cards.json entry", () => {
  const contents = cards({ cards: rows, gc: [], banned: [] });
  const manifest = {
    files: { "cards.json": datasetEntry(contents, "test", "2026-12-17T00:00:00.000Z") },
  };
  const files = addSplitCardFiles({ "cards.json": contents }, manifest);
  for (const name of ["cards-core.json", "cards-text.json"]) {
    expect(manifest.files[name]).toEqual(
      datasetEntry(
        files[name],
        `Split from cards.json ${manifest.files["cards.json"].version}`,
        "2026-12-17T00:00:00.000Z",
      ),
    );
  }
});
