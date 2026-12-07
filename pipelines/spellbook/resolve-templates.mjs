// Finds the cards that can fill each Commander Spellbook "fill-in" piece (a template such as
// "Persist Creature", searched on Scryfall as `keyword:persist t:creature`). Spellbook gives each
// piece a Scryfall search; Scryfall's search API refuses repeated searches from shared CI machines, so
// the searches are evaluated here against Scryfall's bulk card data (scryfall-query.mjs). A search
// that uses syntax the evaluator does not support, or that most cards would match, is reported and
// the piece is left out: the app never guesses which cards fill it.
import { readInputAsText } from "../lib/io.mjs";
import { compileQuery, UnsupportedQuery } from "./scryfall-query.mjs";

/** A piece more cards than this can fill is left out: its card list would grow the app's start-up data
 * (a budgeted download, docs/deploy.md) for a piece almost any deck has. 400 keeps 1,611 of the
 * 1,770 fill-in combos of the Dec 7, 2026 export (097). */
export const MAX_CARDS = 400;

/**
 * @typedef {{ name: string, query: string }} Template
 * @typedef {{ names: string[] | null, total: number, reason?: string }} Resolution
 *   `names` is null when the piece cannot be checked (unsupported search, or too broad).
 * @typedef {import("./scryfall-query.mjs").Card} Card
 */

/**
 * The Commander-legal cards of a Scryfall bulk export (JSON array or one card per line, plain or gzip),
 * one per name, without tokens or art cards.
 * @param {string} path
 * @returns {Card[]}
 */
export function readBulkCards(path) {
  const { text } = readInputAsText(path);
  /** @type {Card[]} */
  const cards = [];
  const seen = new Set();
  for (const [index, rawLine] of text.split("\n").entries()) {
    const line = rawLine.trim().replace(/,$/, "");
    if (!line || line === "[" || line === "]") continue;
    let card;
    try {
      card = JSON.parse(line);
    } catch (cause) {
      throw new Error(`Malformed card input at line ${index + 1}`, { cause });
    }
    if (!card || card.object !== "card" || card.layout === "token" || card.layout === "art_series")
      continue;
    if (seen.has(card.name) || (card.legalities || {}).commander !== "legal") continue;
    seen.add(card.name);
    cards.push(card);
  }
  if (cards.length < 20000)
    throw new Error(`Only ${cards.length} Commander-legal cards in ${path}`);
  return cards;
}

/**
 * The card names that can fill one template.
 * @param {Template} template
 * @param {Card[]} cards Commander-legal cards (readBulkCards)
 * @param {{ maxCards?: number }} [options]
 * @returns {Resolution}
 */
export function resolveTemplate(template, cards, { maxCards = MAX_CARDS } = {}) {
  let test;
  try {
    test = compileQuery(template.query);
  } catch (error) {
    if (error instanceof UnsupportedQuery)
      return { names: null, total: 0, reason: `unsupported search: ${error.message}` };
    throw error;
  }
  const names = cards.filter((card) => test(card)).map((card) => card.name);
  if (names.length > maxCards)
    return { names: null, total: names.length, reason: `too broad (${names.length} cards)` };
  return { names: names.sort(), total: names.length };
}

/**
 * Resolves every template, in order.
 * @param {Template[]} templates
 * @param {Card[]} cards
 * @param {{ maxCards?: number, log?: (line: string) => void }} [options]
 * @returns {Resolution[]}
 */
export function resolveTemplates(templates, cards, options = {}) {
  const log = options.log || (() => {});
  return templates.map((template) => {
    const resolution = resolveTemplate(template, cards, options);
    log(
      `${resolution.names ? resolution.names.length : "-"}\t${template.name}\t${resolution.reason || ""}\t${template.query}`,
    );
    return resolution;
  });
}
