import { describe, expect, it } from "vitest";
import type { CardRecord } from "../cards/tuple.ts";
import { detectCommander, guessCommander } from "./commanders.ts";

const entry = (n: string, ci: string, t = "Legendary Creature — Elf", o = "", qty = 1) => ({
  qty,
  card: { n, ci, t, o } as unknown as CardRecord,
});
const spell = (n: string, ci: string) => entry(n, ci, "Instant");

describe("guessCommander", () => {
  const kinnan = entry("Kinnan, Bonder Prodigy", "GU");
  const emrakul = entry("Emrakul, the Promised End", "");

  it("picks the legend whose colours cover the deck, not the grandest name", () => {
    const list = [spell("Counterspell", "U"), emrakul, spell("Elvish Mystic", "G"), kinnan];
    expect(detectCommander(list)).toEqual(["Kinnan, Bonder Prodigy"]);
    expect(guessCommander(list).others).toEqual([]);
  });

  it("takes the first of several that fit, and names the others", () => {
    const list = [kinnan, entry("Tatyova, Benthic Druid", "GU"), spell("Growth Spiral", "GU")];
    expect(guessCommander(list)).toEqual({
      commanders: ["Kinnan, Bonder Prodigy"],
      others: ["Tatyova, Benthic Druid"],
    });
  });

  it("pairs partners when the deck needs both colours, but not when one legend covers it", () => {
    const tymna = entry("Tymna the Weaver", "WB", undefined, "Partner");
    const kraum = entry("Kraum, Ludevic's Opus", "UR", undefined, "Partner");
    expect(detectCommander([tymna, kraum, spell("Dovin's Veto", "WU")])).toEqual([
      tymna.card.n,
      kraum.card.n,
    ]);
    const five = entry("Kenrith, the Returned King", "WUBRG");
    expect(detectCommander([five, tymna, kraum, spell("Assassin's Trophy", "BG")])).toEqual([
      five.card.n,
    ]);
  });

  it("prefers a creature to a planeswalker that may not lead, and keeps a named commander", () => {
    const jace = entry("Jace, the Mind Sculptor", "U", "Legendary Planeswalker — Jace");
    const talrand = entry("Talrand, Sky Summoner", "U");
    expect(detectCommander([jace, talrand])).toEqual([talrand.card.n]);
    expect(detectCommander([jace, talrand], [jace.card.n])).toEqual([jace.card.n]);
    expect(detectCommander([spell("Opt", "U")])).toEqual([]);
  });
});
