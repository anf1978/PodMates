import { describe, expect, it } from "vitest";
import { DEFAULT_IMPACT_CARDS } from "../../src/data/impact-defaults.ts";
import { fitImpactCards, fixtureInput } from "./impact-cards.mjs";

describe("default impact cards", () => {
  const fitted = fitImpactCards(fixtureInput());

  // A failure means the reference decks or the engine's card traits changed what the rule picks.
  // Refit deliberately: run `node pipelines/reference-corpus/impact-cards.mjs`, copy its list into
  // src/data/impact-defaults.ts and document it (an /engine-change: it moves Power; see 058).
  it("are exactly the cards the documented rule picks from the reference decks", () => {
    expect([...DEFAULT_IMPACT_CARDS]).toEqual(fitted.map((x) => x.name));
  });

  it("meet the thresholds and leave out Game Changers and non-fast-mana lands", () => {
    for (const x of fitted) {
      expect(x.cedh, x.name).toBeGreaterThanOrEqual(7);
      expect(x.tuned, x.name).toBeLessThanOrEqual(2);
      expect(x.precons, x.name).toBeLessThanOrEqual(1);
    }
    const names = fitted.map((x) => x.name);
    expect(names).toContain("Gemstone Caverns");
    expect(names).not.toContain("Volcanic Island");
  });
});
