import { describe, expect, it } from "vitest";
import {
  GAME_CHANGER_CATEGORIES,
  GAME_CHANGER_REASONS,
  PERMANENT_FAST_MANA,
} from "./game-changers.ts";

// The official list as of the Commander Brackets update of Dec 14, 2026: 59 cards in five categories.
describe("Game Changer reasons", () => {
  const entries = Object.entries(GAME_CHANGER_REASONS);

  it("covers the 59 official Game Changers", () => {
    expect(entries).toHaveLength(59);
  });

  it("uses the official category sizes", () => {
    const sizes = Object.fromEntries(
      GAME_CHANGER_CATEGORIES.map((c) => [c, entries.filter(([, r]) => r.cat === c).length]),
    );
    expect(sizes).toEqual({
      Disruption: 17,
      Tutors: 15,
      "Resource Advantage": 11,
      "Permanent Fast Mana": 12,
      "Combo Pieces": 4,
    });
  });

  it("lists the twelve Permanent Fast Mana cards", () => {
    expect([...PERMANENT_FAST_MANA].sort()).toEqual(
      [
        "Ancient Tomb",
        "Chrome Mox",
        "Gaea's Cradle",
        "Gemstone Caverns",
        "Grim Monolith",
        "Lion's Eye Diamond",
        "Mana Vault",
        "Mishra's Workshop",
        "Mox Amber",
        "Mox Diamond",
        "Mox Opal",
        "Serra's Sanctum",
      ].sort(),
    );
  });

  it("no longer lists the four cards removed on Dec 14, 2026", () => {
    for (const n of ["Biorhythm", "Coalition Victory", "Consecrated Sphinx", "Panoptic Mirror"])
      expect(GAME_CHANGER_REASONS[n]).toBeUndefined();
  });

  it("gives every card a reason", () => {
    for (const [, r] of entries) expect(r.why.length).toBeGreaterThan(20);
  });
});
