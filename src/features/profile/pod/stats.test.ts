import { expect, it } from "vitest";
import { analyzeDeck } from "../../../engine/analyze.ts";
import { createEngineContext } from "../../../engine/context.ts";
import type { PublicProfileAnalysis } from "../public-types.ts";
import { spreadDots } from "./pace-chart.ts";
import {
  bracketsByPlayer,
  colourPairs,
  petCards,
  podFavourites,
  sparkLadder,
  superlatives,
  toPodDeck,
  unusedWinStyles,
  winStyles,
  type PodDeck,
} from "./stats.ts";

const empty = analyzeDeck(createEngineContext({ cards: [], spellbook: null, winRates: [] }), []);

function deck(id: number, over: Partial<PodDeck> = {}): PodDeck {
  const source: PublicProfileAnalysis = {
    agg: empty,
    name: `Deck ${id}`,
    commanderLabel: `Deck ${id}`,
    commanders: [`Deck ${id}`],
    style: "Midrange",
    pace: 5,
    commandSpark: 5,
    scores: { speed: 5, consistency: 5, versatility: 5, disruption: 5, powerLevel: 5 },
    _ownerUid: "a",
    _ownerName: "Alex",
  };
  return { ...toPodDeck(source, id, () => "GW"), ...over };
}

it("reads a deck's colours in WUBRG order, and leaves them unknown when a commander isn't found", () => {
  expect(deck(0).identity).toBe("WG");
  expect(toPodDeck(deck(0).source, 0, () => undefined).identity).toBeNull();
  expect(toPodDeck(deck(0).source, 0, () => "").identity).toBe("");
});

it("orders the ladder by Spark and names outliers only when they stand well apart", () => {
  const sparks = [5, 5.2, 4.8, 5.1, 9];
  const rows = sparkLadder(sparks.map((spark, id) => deck(id, { spark })));
  expect(rows.map((row) => row.deck.spark)).toEqual([9, 5.2, 5.1, 5, 4.8]);
  expect(rows.map((row) => row.outlier)).toEqual(["above", null, null, null, null]);
  expect(sparkLadder([deck(0), deck(1, { spark: 9 })]).every((row) => !row.outlier)).toBe(true);
  const close = [5, 5, 5, 5, 5.4].map((spark, id) => deck(id, { spark }));
  expect(sparkLadder(close).every((row) => !row.outlier)).toBe(true);
});

it("names each superlative's deck", () => {
  const base = deck(0).scores;
  const decks = [
    deck(0, { scores: { ...base, speed: 9, disruption: 2 }, cards: ["Shared", "Sol Ring"] }),
    deck(1, { scores: { ...base, disruption: 9, speed: 1 }, cards: ["Shared", "Odd", "Odder"] }),
    deck(2, { scores: { ...base, consistency: 6 }, cards: ["Shared"] }),
  ];
  expect(superlatives(decks).map((a) => [a.title, a.deck.id])).toEqual([
    ["Fastest", 0],
    ["Most venomous", 1],
    ["Most consistent", 2],
    ["Biggest all-rounder", 2],
    ["Strangest", 1],
  ]);
  expect(superlatives(decks)[4]!.detail).toBe("2 cards no other deck here plays");
  expect(superlatives(decks.slice(0, 1))).toEqual([]);
});

it("counts favourites without lands or cards that are in every deck anywhere", () => {
  const lands = new Set(["Command Tower"]);
  const cards = ["Sol Ring", "Forest", "Command Tower", "Rhystic Study"];
  const decks = [
    deck(0, { cards, lands }),
    deck(1, { cards, lands }),
    deck(2, { cards: ["Solo"] }),
  ];
  expect(podFavourites(decks)).toEqual([{ name: "Rhystic Study", count: 2 }]);
});

it("finds one player's own signature cards", () => {
  const sam = { owner: "s", ownerName: "Sam" };
  const decks = [
    deck(0, { cards: ["Pet", "Both", "Once"] }),
    deck(1, { cards: ["Pet", "Both"] }),
    deck(2, { cards: ["Both"], ...sam }),
  ];
  expect(petCards(decks)).toEqual([
    { owner: "a", ownerName: "Alex", cards: [{ name: "Pet", count: 2 }] },
  ]);
  expect(petCards(decks.slice(0, 2))).toEqual([]);
});

it("counts win styles, colour pairs and brackets per player, and shows the gaps", () => {
  const decks = [
    deck(0, { winsWith: "Mill", identity: "UB", bracketKey: "3" }),
    deck(1, { winsWith: "Mill", identity: "WUB", bracketKey: "3", owner: "s", ownerName: "Sam" }),
    deck(2, { bracketKey: "" }),
  ];
  expect(winStyles(decks)[0]).toEqual({ name: "Mill", count: 2 });
  expect(unusedWinStyles(decks)).not.toContain("Mill");
  expect(unusedWinStyles(decks)).toContain("Voltron");
  expect(
    colourPairs(decks)
      .filter((pair) => pair.count)
      .map((pair) => pair.name),
  ).toEqual(["Dimir", "Selesnya"]);
  const rows = bracketsByPlayer(decks);
  expect(rows.map((row) => [row.key, row.total])).toEqual([["3", 2]]);
  expect(rows[0]!.owners.map((owner) => owner.name)).toEqual(["Alex", "Sam"]);
});

it("moves decks with the same scores apart and leaves clear ones where they are", () => {
  const dots = spreadDots(
    [
      { x: 200, y: 200 },
      { x: 200, y: 200 },
      { x: 200, y: 200 },
      { x: 300, y: 60 },
    ],
    12,
  );
  for (let i = 0; i < dots.length; i++)
    for (let j = i + 1; j < dots.length; j++)
      expect(Math.hypot(dots[i]!.dx - dots[j]!.dx, dots[i]!.dy - dots[j]!.dy)).toBeGreaterThan(22);
  expect(dots[3]).toEqual({ x: 300, y: 60, dx: 300, dy: 60 });
});
