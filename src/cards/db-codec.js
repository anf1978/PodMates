// @ts-check
// Decodes the published gzip/base64 card database into card records, on the worker
// thread or (as a fallback) the main thread. Shared with the golden harness, so it
// must stay DOM-free; tuple positions are read only through src/cards/tuple.ts.

import { cardFromTuple, cardName } from "./tuple.ts";

/** @typedef {import("./tuple.ts").CardTuple} CardTuple */
/** @typedef {import("./tuple.ts").CardRecord} CardRecord */
/**
 * The published payload comes in two layouts with the same fields. Rows (`cards`) hold one tuple per
 * card; columns (`v: 2`, `cols`) hold one array per tuple position, which gzips about 13% smaller
 * because each column's values look alike (105). Readers accept both.
 * @typedef {{gc: string[], banned: string[], cards?: CardTuple[], v?: number, cols?: unknown[][]}} CardPayload
 */
/** @typedef {(message: string, percent: number) => void} Progress */

/**
 * The payload's card tuples, whichever layout it uses.
 * @param {CardPayload} payload
 * @returns {CardTuple[]}
 */
export function cardTuples(payload) {
  if (Array.isArray(payload.cards)) return payload.cards;
  const cols = payload.cols;
  if (!Array.isArray(cols) || !cols.length || !cols.every(Array.isArray)) {
    throw new Error("Card database has neither card rows nor card columns");
  }
  const count = cols[0].length;
  if (!cols.every((col) => col.length === count)) {
    throw new Error("Card database columns have different lengths");
  }
  /** @type {CardTuple[]} */
  const rows = new Array(count);
  for (let i = 0; i < count; i++) {
    const row = new Array(cols.length);
    for (let field = 0; field < cols.length; field++) row[field] = cols[field][i];
    rows[i] = /** @type {CardTuple} */ (/** @type {unknown} */ (row));
  }
  return rows;
}

/**
 * Card tuples as the column layout: one array per tuple position. Rows must all have the same length.
 * @param {unknown[][]} rows
 * @returns {unknown[][]}
 */
export function cardColumns(rows) {
  const width = rows.length ? rows[0].length : 0;
  if (rows.some((row) => row.length !== width)) {
    throw new Error("Card rows have different lengths; refusing to write columns");
  }
  return Array.from({ length: width }, (_, field) => rows.map((row) => row[field]));
}

/**
 * @param {CardPayload} payload
 * @param {Progress} [report]
 * @returns {CardRecord[]}
 */
export function decodeCardRecords(payload, report = () => {}) {
  const gcSet = new Set(payload.gc);
  const bannedSet = new Set(payload.banned);
  const tuples = cardTuples(payload);
  return tuples.map((tuple, i) => {
    if (i % 1024 === 0) report("Building card records...", 70 + (i / tuples.length) * 15);
    return cardFromTuple(tuple, {
      gameChanger: gcSet.has(cardName(tuple)),
      banned: bannedSet.has(cardName(tuple)),
    });
  });
}

/**
 * Decodes a published gzip/base64 dataset string into its JSON value (the card database, its text file).
 * @param {string} compressed
 * @param {Progress} [report]
 * @returns {Promise<unknown>}
 */
export async function decodeGzipBase64Json(compressed, report = () => {}) {
  if (typeof DecompressionStream === "undefined") {
    throw new Error(
      "This browser doesn't support DecompressionStream, which the card database requires. Try updating your browser, or use a recent Chrome or Safari.",
    );
  }
  report("Decoding compressed data...", 25);
  const binary = atob(compressed);
  const bytes = new Uint8Array(binary.length);
  const chunkSize = 65536;
  for (let start = 0; start < binary.length; start += chunkSize) {
    const end = Math.min(start + chunkSize, binary.length);
    for (let i = start; i < end; i++) bytes[i] = binary.charCodeAt(i);
    report("Decoding compressed data...", 25 + (end / binary.length) * 10);
    if (end < binary.length) await new Promise((resolve) => setTimeout(resolve, 0));
  }
  report("Decompressing card data...", 35);
  const stream = new DecompressionStream("gzip");
  const writer = stream.writable.getWriter();
  // Drain concurrently with write/close to avoid transform-stream backpressure deadlock.
  const writing = writer.write(bytes).then(() => writer.close());
  const reading = (async () => {
    const reader = stream.readable.getReader();
    const chunks = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      total += value.length;
      report("Decompressing card data...", 35 + Math.min(25, total / 1_000_000));
    }
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }
    return merged;
  })();
  const [merged] = await Promise.all([reading, writing]).catch((error) => {
    throw new Error(
      `Could not decompress card database: ${error instanceof Error ? error.message || error.name : String(error)}`,
      { cause: error },
    );
  });
  report("Parsing card data...", 65);
  return JSON.parse(new TextDecoder().decode(merged));
}

/**
 * @param {string} compressed
 * @param {Progress} [report]
 * @returns {Promise<CardRecord[]>}
 */
export async function decodeCardDatabase(compressed, report = () => {}) {
  const payload = /** @type {CardPayload} */ (await decodeGzipBase64Json(compressed, report));
  const cards = decodeCardRecords(payload, report);
  if (!cards.length) throw new Error("CARD_DB missing or empty after decompression");
  return cards;
}

/**
 * The card text file split from the card database (119): the Oracle text of each card's faces, in card order.
 * @typedef {{ count: number, check: string[], o: string[], ob: (string | null | undefined)[] }} CardTextPayload
 */

/**
 * Fills each record's Oracle text from the card text file, in place. The records must be the core file's, in
 * its order; a text file from another build is refused rather than merged onto the wrong cards.
 * @param {CardRecord[]} cards
 * @param {CardTextPayload} text
 */
export function applyCardText(cards, text) {
  const count = cards.length;
  const expected = count ? [cards[0].n, cards[Math.floor(count / 2)].n, cards[count - 1].n] : [];
  if (
    !text ||
    text.count !== count ||
    !Array.isArray(text.o) ||
    text.o.length !== count ||
    !Array.isArray(text.ob) ||
    text.ob.length !== count ||
    !Array.isArray(text.check) ||
    text.check.join("\u0000") !== expected.join("\u0000")
  ) {
    throw new Error(
      "Card text file does not match the card database; reload the page to fetch both again",
    );
  }
  for (let i = 0; i < count; i++) {
    const card = cards[i];
    card.o = text.o[i] || "";
    // Same as the tuple accessor: a missing back face stays undefined.
    card.ob = text.ob[i] ?? undefined;
  }
}
