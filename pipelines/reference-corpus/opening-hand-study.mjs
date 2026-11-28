// Research pass for the Monte Carlo opening hands (change 056): runs simulateOpeningHands over every
// Try-a-Deck sample and every tuned and cEDH reference deck with the pinned golden fixtures, next to the
// deck's current Speed and Consistency, and writes a dated snapshot with per-tier summaries and
// correlations. It is a report, not an input: nothing reads it, and no test pins it (its "current scores"
// are those of the engine on the day it ran).
//
// Usage: node pipelines/reference-corpus/opening-hand-study.mjs [out.json]
//        (default: pipelines/reference-corpus/opening-hand-study.json)
import { readFileSync, writeFileSync } from "node:fs";
import { buildLookupIndexes, matchDecklist } from "../../src/cards/lookup.ts";
import { parseDecklist } from "../../src/cards/parse-decklist.ts";
import {
  analyzeDeck,
  buildSpellbookIndex,
  createEngineContext,
  OPENING_HAND_GAMES,
  detectWinCondition,
  parseCommanderField,
  scoreConsistency,
  scoreSpeed,
} from "../../src/engine/index.ts";
import { simulateOpeningHands } from "../../src/engine/opening-hand/index.ts";
import { isMain } from "../lib/cli.mjs";
import { readReferenceDecks } from "./reference-decks.mjs";

const fixture = (name) =>
  JSON.parse(readFileSync(new URL(`../../tests/golden/fixtures/${name}`, import.meta.url), "utf8"));

/** Pearson correlation. @param {number[]} a @param {number[]} b */
export function correlation(a, b) {
  const n = a.length;
  const ma = a.reduce((s, v) => s + v, 0) / n;
  const mb = b.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i++) {
    num += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return da && db ? Math.round((num / Math.sqrt(da * db)) * 1000) / 1000 : 0;
}

/** [min, p25, median, p75, max] of a list. @param {number[]} values */
export function quartiles(values) {
  const s = values.slice().sort((x, y) => x - y);
  const at = (q) => s[Math.min(s.length - 1, Math.floor(q * s.length))];
  return [s[0], at(0.25), at(0.5), at(0.75), s[s.length - 1]].map(
    (v) => Math.round(v * 1000) / 1000,
  );
}

/** The figures the study compares, per deck. @param {any} s */
export function studyFigures(s) {
  return {
    keepFirstSeven: s.keepFirstSeven,
    functionalStart: s.functionalStart,
    flood: s.flood,
    reliability: Math.round((s.functionalStart - s.flood) * 1000) / 1000,
    manaStallTurn3: s.manaStallTurn3,
    colorsByTurn3: s.colorsByTurn3,
    manaTurn4Median: s.manaTurn4.median,
    spentTurns1to4: s.spentTurns1to4.mean,
    commanderByTurn4: s.commanderByTurn4,
    tutoredLand: s.tutoredLand,
  };
}

function main(argv) {
  const out = argv[0] || new URL("./opening-hand-study.json", import.meta.url);
  const cards = fixture("cards.json");
  const ctx = createEngineContext({
    cards,
    spellbook: buildSpellbookIndex(fixture("spellbook.json")),
    winRates: fixture("winrates.json"),
  });
  const indexes = buildLookupIndexes(cards);
  const samples = JSON.parse(
    readFileSync(new URL("../../public/data/TRY_A_DECK_OPTIONS.json", import.meta.url), "utf8"),
  ).map((s) => ({ ...s, tier: s.source === "precon" ? "p" : "t" }));
  const decks = [...samples, ...readReferenceDecks()];
  const rows = decks.map((deck) => {
    const { matched } = matchDecklist(parseDecklist(deck.decklist).entries, cards, indexes);
    const commanders = parseCommanderField(ctx, deck.commander, matched);
    const agg = analyzeDeck(ctx, matched, commanders);
    const winCons = detectWinCondition(agg);
    const specific = winCons.length > 0 && winCons[0]?.confidence !== "fallback";
    const identity = [
      ...new Set(commanders.flatMap((n) => [...(cards.find((c) => c.n === n)?.ci || "")])),
    ].join("");
    const sim = simulateOpeningHands(matched, commanders, identity);
    return {
      key: deck.key,
      tier: deck.tier,
      lands: agg.landCount,
      speed: Math.round(scoreSpeed(agg, specific) * 10) / 10,
      consistency: Math.round(scoreConsistency(agg) * 10) / 10,
      ...(sim ? studyFigures(sim) : {}),
    };
  });
  const figureKeys = Object.keys(studyFigures(simulateOpeningHandsSample()));
  const tiers = Object.fromEntries(
    ["p", "t", "c"].map((tier) => {
      const list = rows.filter((r) => r.tier === tier);
      return [
        tier,
        Object.fromEntries(
          ["lands", "speed", "consistency", ...figureKeys].map((k) => [
            k,
            quartiles(list.map((r) => r[k])),
          ]),
        ),
      ];
    }),
  );
  const correlations = Object.fromEntries(
    ["lands", ...figureKeys].map((k) => [
      k,
      {
        speed: correlation(
          rows.map((r) => r[k]),
          rows.map((r) => r.speed),
        ),
        consistency: correlation(
          rows.map((r) => r[k]),
          rows.map((r) => r.consistency),
        ),
      },
    ]),
  );
  const report = {
    about:
      `Monte Carlo opening-hand study (change 056): ${OPENING_HAND_GAMES.toLocaleString("en-US")} seeded goldfish games of turns 1-6 per deck ` +
      "(standard keep rule, free first mulligan, London mulligan; tutors fetch a land when the hand has " +
      "none), next to that day's Speed and Consistency. Tiers: p precons, t tuned, c cEDH. Quartiles are " +
      "[min, p25, median, p75, max].",
    date: new Date().toISOString().slice(0, 10),
    decks: rows.length,
    tiers,
    correlations,
    rows,
  };
  writeFileSync(out, JSON.stringify(report, null, 1) + "\n");
  console.log(`${rows.length} decks written`);
}

/** A placeholder result for listing the figure keys. */
function simulateOpeningHandsSample() {
  const spread = { p25: 0, median: 0, p75: 0, mean: 0 };
  return {
    keepFirstSeven: 0,
    functionalStart: 0,
    flood: 0,
    manaStallTurn3: 0,
    colorsByTurn3: 0,
    manaTurn4: spread,
    spentTurns1to4: spread,
    commanderByTurn4: 0,
    tutoredLand: 0,
  };
}

if (isMain(import.meta.url)) main(process.argv.slice(2));
