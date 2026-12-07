// Showcase decks (093): the source here and the published Try-a-Deck library stay in step.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { mergeShowcase, readShowcaseDecks } from "./add-showcase-decks.mjs";

const published = JSON.parse(
  readFileSync(new URL("../../public/data/TRY_A_DECK_OPTIONS.json", import.meta.url), "utf8"),
);

describe("showcase decks", () => {
  it("replaces a sample with the same key where it stands and appends new ones", () => {
    const samples = [{ key: "a" }, { key: "b", old: true }, { key: "c" }];
    expect(mergeShowcase(samples, [{ key: "b" }, { key: "d" }])).toEqual([
      { key: "a" },
      { key: "b" },
      { key: "c" },
      { key: "d" },
    ]);
  });

  it("are 100-card curated samples marked as showcase, without their provenance", () => {
    const decks = readShowcaseDecks();
    expect(decks.length).toBeGreaterThan(0);
    for (const deck of decks) {
      expect(deck).toMatchObject({ source: "curated", showcase: true });
      expect(deck).not.toHaveProperty("provenance");
      expect(deck).not.toHaveProperty("list");
      expect(deck.decklist.split("\n")[0]).toBe(`1 ${deck.commander}`);
    }
  });

  it("are published as this pipeline writes them (run add-showcase-decks.mjs after editing)", () => {
    for (const deck of readShowcaseDecks())
      expect(published.find((sample) => sample.key === deck.key)).toEqual(deck);
    expect(published.filter((sample) => sample.showcase).map((sample) => sample.key)).toEqual(
      readShowcaseDecks().map((deck) => deck.key),
    );
  });
});
