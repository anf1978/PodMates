// Mass land denial as Wizards' Commander brackets define it (change 062): destroying, exiling or forcing
// the sacrifice of four or more lands per player without replacing them.
import { describe, expect, it } from "vitest";
import type { CardRecord } from "../cards/tuple.ts";
import { classifyCard } from "./classify.ts";

const card = (n: string, o: string, t = "Sorcery"): CardRecord => ({
  n,
  t,
  o,
  c: "{3}{R}",
  m: 4,
  ci: "R",
  p: "",
  r: "rare",
  g: false,
  b: false,
});
const mld = (o: string, t?: string) => classifyCard(card("Test", o, t)).mld;

describe("mass land denial", () => {
  it("tags lands destroyed, exiled or sacrificed en masse", () => {
    expect(mld("Destroy all lands.")).toBe(true);
    expect(mld("Destroy all nonbasic lands.")).toBe(true);
    expect(mld("Destroy all Islands.")).toBe(true);
    expect(mld("Destroy all artifacts, creatures, and lands. They can't be regenerated.")).toBe(
      true,
    );
    expect(mld("When this creature enters, exile all lands.", "Creature — Horror")).toBe(true);
    expect(mld("Each player sacrifices four lands of their choice.")).toBe(true);
    expect(mld("Each player sacrifices X lands of their choice.")).toBe(true);
    expect(mld("Each player sacrifices a land of their choice for each card in your hand.")).toBe(
      true,
    );
    expect(
      mld(
        "Each player loses X life, discards X cards, sacrifices X creatures of their choice, then sacrifices X lands of their choice.",
      ),
    ).toBe(true);
    expect(
      mld(
        "Each player chooses from the lands they control a land of each basic land type, then sacrifices the rest.",
      ),
    ).toBe(true);
  });

  it("does not tag lands that are replaced", () => {
    expect(
      mld(
        "Destroy all nonbasic lands. For each land destroyed this way, its controller may search their library for a basic land card and put it onto the battlefield. Then each player who searched their library this way shuffles.",
      ),
    ).toBe(false);
    expect(
      mld(
        "Each player sacrifices all artifacts, enchantments, and nonbasic lands they control. For each land sacrificed this way, its controller may search their library for a basic land card and put it onto the battlefield tapped.",
      ),
    ).toBe(false);
  });

  it("does not tag one land per player, a single target or a few lands", () => {
    expect(mld("Each player sacrifices a land of their choice.")).toBe(false);
    expect(
      mld(
        "Destroy target land. If that land was legendary, its controller sacrifices another land of their choice.",
      ),
    ).toBe(false);
    expect(
      mld(
        "When this creature becomes monstrous, each player sacrifices three lands of their choice.",
        "Creature — Dragon",
      ),
    ).toBe(false);
  });

  it("does not tag text that only mentions lands, or your own lands as a cost", () => {
    expect(
      mld(
        "−5: Destroy all other permanents except for lands and tokens.",
        "Legendary Planeswalker — Elspeth",
      ),
    ).toBe(false);
    expect(
      mld("Destroy all creatures. Lands you control don't untap during your next untap step."),
    ).toBe(false);
    expect(mld("As an additional cost to cast this spell, sacrifice five lands.")).toBe(false);
    expect(mld("Sacrifice all lands you control: create a token.", "Legendary Land")).toBe(false);
  });
  it("tags changing what lands make, keeping lands tapped and bouncing them (064)", () => {
    expect(mld("Nonbasic lands are Mountains.", "Enchantment")).toBe(true);
    expect(mld("Nonbasic lands are Islands.", "Creature — Merfolk Wizard")).toBe(true);
    expect(
      mld(
        "If a land is tapped for mana, it produces {B} instead of any other type and amount.",
        "Enchantment",
      ),
    ).toBe(true);
    expect(
      mld(
        "As long as this artifact is untapped, players can't untap more than one land during their untap steps.",
        "Artifact",
      ),
    ).toBe(true);
    expect(
      mld(
        "As long as this artifact is untapped, players can't untap more than two permanents during their untap steps.",
        "Artifact",
      ),
    ).toBe(true);
    expect(
      mld("Nonbasic lands don't untap during their controllers' untap steps.", "Enchantment"),
    ).toBe(true);
    expect(mld("Islands don't untap during their controllers' untap steps.", "Enchantment")).toBe(
      true,
    );
    expect(mld("Return all lands to their owners' hands.")).toBe(true);
    expect(mld("Return all permanents to their owners' hands.")).toBe(true);
  });

  it("leaves creature, artifact, own-land and partial effects out", () => {
    expect(
      mld("Players can't untap more than one creature during their untap steps.", "Enchantment"),
    ).toBe(false);
    expect(
      mld("Players can't untap more than one artifact during their untap steps.", "Artifact"),
    ).toBe(false);
    expect(
      mld("You can't untap more than one land during your untap step.", "Creature — Wurm"),
    ).toBe(false);
    expect(
      mld("All lands are Islands in addition to their other types.", "Creature — Leviathan"),
    ).toBe(false);
    expect(mld("All lands lose all abilities except mana abilities.", "Enchantment")).toBe(false);
    expect(
      mld(
        "Return all permanents to their owners' hands except for Giants, Wizards, and lands.",
        "Creature — Giant",
      ),
    ).toBe(false);
    expect(mld("Enchant land. Enchanted land is an Island.", "Enchantment — Aura")).toBe(false);
  });
});
