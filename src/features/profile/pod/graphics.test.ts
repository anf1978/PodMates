// The picture logic behind the pod profile: name labels, podium places and each player's face.
// @vitest-environment happy-dom
import { expect, it } from "vitest";
import { html, render } from "../../../ui/html.ts";
import { usualCommanders, type Standing } from "./battles.ts";
import { cardFan } from "./card-fan.ts";
import { placeLabels } from "./pace-chart.ts";
import { podiumPlaces } from "./podium.ts";
import { axisRange, type PodDeck } from "./stats.ts";

it("keeps names off each other and the dots, dropping one with nowhere to go", () => {
  const alone = placeLabels([{ text: "Krenko", dx: 200, dy: 200 }], 15);
  expect(alone[0]).toMatchObject({ text: "Krenko", x: 200 });
  const pair = placeLabels(
    [
      { text: "Krenko", dx: 200, dy: 200 },
      { text: "Atraxa", dx: 200, dy: 232 },
    ],
    15,
  );
  expect(pair[0]!.y).toBeLessThan(200);
  expect(pair[1]!.y).toBeGreaterThan(232);
  const crowd = Array.from({ length: 49 }, (_, i) => ({
    text: "A long enough name",
    dx: 110 + (i % 7) * 31,
    dy: 110 + Math.floor(i / 7) * 31,
  }));
  expect(placeLabels(crowd, 15)[24]).toBeNull();
});

const row = (key: string, wins: number, decided: number): Standing => ({
  key,
  name: key,
  played: decided,
  decided,
  wins,
});

it("shares a place between equal records and leaves out players without a win", () => {
  const places = podiumPlaces([row("a", 3, 6), row("b", 2, 6), row("c", 2, 6), row("d", 1, 6)]);
  expect(places.map((p) => [p.row.key, p.place])).toEqual([
    ["a", 1],
    ["b", 2],
    ["c", 2],
  ]);
  expect(podiumPlaces([row("a", 0, 2)])).toEqual([]);
});

it("finds each player's most-played commander", () => {
  const battle = (commander: string) => ({
    decks: [{ uid: "me", commander }],
    createdAt: 1,
    feedbackResponses: [],
  });
  const member = { uid: "me", displayLabel: "Me", displayName: "Me", nameClash: false };
  const found = usualCommanders(
    [battle("Krenko"), battle("Tymna / Thrasios"), battle("Tymna / Kraum")],
    [member],
  );
  expect([...found]).toEqual([["me", "Tymna"]]);
});

it("reads the lowest and highest deck on each axis", () => {
  const deck = (speed: number) =>
    ({
      scores: { speed, consistency: 5, versatility: 5, disruption: 5, powerLevel: 5 },
    }) as PodDeck;
  const { low, high } = axisRange([deck(3), deck(8), deck(5)]);
  expect([low.speed, high.speed, low.consistency]).toEqual([3, 8, 5]);
});

it("names every card in a hand, with or without its picture", () => {
  const host = document.createElement("div");
  const cards = [
    { name: "Rhystic Study", count: 4 },
    { name: "Cyclonic Rift", count: 3 },
  ];
  render(
    html`${cardFan(cards, (name) => (name === "Cyclonic Rift" ? "https://x/a.jpg" : undefined))}`,
    host,
  );
  const held = [...host.querySelectorAll("[data-card-name]")];
  expect(held.map((el) => el.getAttribute("aria-label"))).toEqual([
    "Rhystic Study, in 4 decks",
    "Cyclonic Rift, in 3 decks",
  ]);
  expect(held[0]!.textContent).toContain("Rhystic Study");
  expect(host.querySelectorAll("img")).toHaveLength(1);
});
