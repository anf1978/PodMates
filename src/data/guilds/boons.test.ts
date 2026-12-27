import { describe, expect, it } from "vitest";
import { GUILD_BOONS, guildBoonById } from "./boons";
import { ENDINGS } from "./endings";
import { GUILD_IDS } from "./guilds";

describe("guild Boons", () => {
  it("have their own names, texts and ids", () => {
    for (const key of ["id", "name", "text"] as const)
      expect(new Set(GUILD_BOONS.map((b) => b[key])).size, key).toBe(GUILD_BOONS.length);
    expect(guildBoonById(GUILD_BOONS[0].id)).toBe(GUILD_BOONS[0]);
  });

  it("give every guild four at level 1 and a mix of timings at every level", () => {
    for (const guild of GUILD_IDS)
      expect(GUILD_BOONS.filter((b) => b.guild === guild && b.level === 1)).toHaveLength(4);
    for (const level of [1, 2, 3, 4]) {
      const shared = GUILD_BOONS.filter((b) => !b.guild && b.level === level);
      expect(shared).toHaveLength(16);
      for (const when of ["now", "next", "hold"])
        expect(shared.filter((b) => b.when === when).length).toBeGreaterThanOrEqual(5);
    }
  });
});

describe("endings", () => {
  it("name the winner, for every guild", () => {
    for (const guild of GUILD_IDS) {
      expect(ENDINGS[guild].length).toBeGreaterThanOrEqual(1);
      for (const ending of ENDINGS[guild]) expect(ending.text).toMatch(/\{(player|commander)\}/);
    }
    const titles = GUILD_IDS.flatMap((g) => ENDINGS[g].map((e) => e.title));
    expect(new Set(titles).size).toBe(titles.length);
  });
});
