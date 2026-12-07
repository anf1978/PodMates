// Setup needs (change 099): a Spellbook line that needs "a way to gain life" looks for it in the rest
// of the deck; with nothing to meet it the line counts for half.
import { describe, expect, it } from "vitest";
import type { SpellbookSnapshot } from "../../src/engine/context.ts";
import { UNMET_NEED_FACTOR, setupNeedCards } from "../../src/engine/combo-setup-needs.ts";
import { createHarness, readFixture } from "./harness.ts";

const snapshot: SpellbookSnapshot = {
  n: ["Marauding Blight-Priest", "Exquisite Blood"],
  o: ["Infinite lifeloss"],
  q: ["gain life", "untap a land"],
  // Marauding Blight-Priest + Exquisite Blood: a win once you gain life.
  c: [[[0, 1], 6, 0, 16, null, [0]]],
};
const harness = createHarness(readFixture("cards.json"), snapshot);
// The same combo without setup needs: what the line is worth when nothing else is asked of the deck.
const plain = createHarness(readFixture("cards.json"), { ...snapshot, c: [[[0, 1], 6, 0, 16]] });
const line = (cards: string[], snap = harness) =>
  snap
    .analyzeSample({
      key: "test",
      commander: "Sheoldred, Whispering One",
      decklist: [
        "1 Sheoldred, Whispering One",
        "1 Marauding Blight-Priest",
        "1 Exquisite Blood",
        ...cards.map((c) => "1 " + c),
        "60 Swamp",
      ].join("\n"),
    })
    .analysis.detectedComboDetails.find((d) => d.source === "spellbook")!;

describe("setup needs", () => {
  it("lists the deck's other cards that meet the need", () => {
    const d = line(["Vampire Nighthawk", "Sign in Blood"]);
    expect(d.setupNeeds).toEqual([{ need: "gain life", cards: ["Vampire Nighthawk"] }]);
  });
  it("counts the line for half when nothing meets it", () => {
    const unmet = line(["Sign in Blood"]);
    expect(unmet.setupNeeds).toEqual([{ need: "gain life", cards: [] }]);
    expect(unmet.reliability).toBeCloseTo(
      line(["Sign in Blood"], plain).reliability * UNMET_NEED_FACTOR,
      5,
    );
    expect(line(["Vampire Nighthawk"]).reliability).toBe(
      line(["Vampire Nighthawk"], plain).reliability,
    );
  });
  it("shows a need it does not check, without changing the score", () => {
    const other = createHarness(readFixture("cards.json"), {
      ...snapshot,
      c: [[[0, 1], 6, 0, 16, null, [1]]],
    });
    const d = line(["Sign in Blood"], other);
    expect(d.setupNeeds).toEqual([{ need: "untap a land", cards: null }]);
    expect(d.reliability).toBe(line(["Sign in Blood"], plain).reliability);
  });
  it("reads lifelink and 'you gain' text, not the combo's own pieces", () => {
    const cards = new Map([
      ["Vampire Nighthawk", { o: "Flying, deathtouch, lifelink", t: "Creature — Vampire" }],
      [
        "Exquisite Blood",
        { o: "Whenever an opponent loses life, you gain that much life.", t: "Enchantment" },
      ],
      ["Sign in Blood", { o: "Target player draws two cards and loses 2 life.", t: "Sorcery" }],
    ]);
    expect(
      setupNeedCards("gain life", new Set(cards.keys()), cards, new Set(["Exquisite Blood"])),
    ).toEqual(["Vampire Nighthawk"]);
    expect(setupNeedCards("juggle", new Set(cards.keys()), cards, new Set())).toBeNull();
    expect(setupNeedCards("draw a card", new Set(cards.keys()), cards, new Set())).toEqual([
      "Sign in Blood",
    ]);
    expect(
      setupNeedCards(
        "cause a creature to enter the battlefield under your control",
        new Set(cards.keys()),
        cards,
        new Set(),
      ),
    ).toEqual(["Vampire Nighthawk"]);
    expect(
      setupNeedCards("give walking ballista lifelink", new Set(cards.keys()), cards, new Set()),
    ).toEqual([]);
  });
});
