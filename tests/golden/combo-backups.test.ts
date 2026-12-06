// Spellbook backups (change 088): a near-duplicate line that swaps one card is kept as that slot's
// backup on the line it duplicates, shown as "A / B" and credited in reliability.
import { describe, expect, it } from "vitest";
import { createHarness } from "./harness.ts";

const harness = createHarness();
const analyze = (cards: string[]) =>
  harness.analyzeSample({
    key: "test",
    commander: "Sisay, Weatherlight Captain",
    decklist: [
      "1 Sisay, Weatherlight Captain",
      ...cards.map((n) => "1 " + n),
      "30 Forest",
      "30 Plains",
    ].join("\n"),
  }).analysis;
const najeelaLine = (cards: string[]) =>
  analyze(cards).detectedComboDetails.find(
    (d) => d.source === "spellbook" && d.matchedNames.includes("Najeela, the Blade-Blossom"),
  );

describe("Spellbook backups", () => {
  it("keeps one-card swaps as backups in the swapped slot", () => {
    const line = najeelaLine([
      "Najeela, the Blade-Blossom",
      "Faeburrow Elder",
      "Derevi, Empyrial Tactician",
      "Bear Umbra",
    ]);
    expect(line?.matchedNames).toHaveLength(2);
    const slot = line?.cards.find((s) => s.includes(" / "));
    expect(slot?.split(" / ").sort()).toEqual([
      "Bear Umbra",
      "Derevi, Empyrial Tactician",
      "Faeburrow Elder",
    ]);
    expect(line?.redundancy).toBe(2);
  });

  it("credits backups in reliability, capped at two", () => {
    const one = najeelaLine(["Najeela, the Blade-Blossom", "Faeburrow Elder"])!;
    const three = najeelaLine([
      "Najeela, the Blade-Blossom",
      "Faeburrow Elder",
      "Derevi, Empyrial Tactician",
      "Bear Umbra",
      "Selvala, Heart of the Wilds",
    ])!;
    expect(one.redundancy).toBe(0);
    expect(three.redundancy).toBe(3);
    // Three backups hit the 0.3 cap, scaled by 0.5 for a game-warping line: +0.15. The added cards
    // also nudge the deck's draw/tutor support a little, hence the small range.
    const gain = three.reliability - one.reliability;
    expect(gain).toBeGreaterThanOrEqual(0.15);
    expect(gain).toBeLessThan(0.2);
  });
});
