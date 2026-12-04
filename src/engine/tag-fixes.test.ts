// Tag fixes (077): Treasure-style self-sacrifice is not a sacrifice outlet, a tax punisher is not
// drain, and reminder text (Ward, cumulative upkeep) does not make a card a punisher.
import { describe, expect, it } from "vitest";
import type { CardRecord } from "../cards/tuple.ts";
import { classifyCard } from "./classify.ts";

const card = (n: string, o: string, t = "Enchantment"): CardRecord => ({
  n,
  t,
  o,
  c: "{2}",
  m: 2,
  ci: "",
  p: "",
  r: "rare",
  g: false,
  b: false,
});
const tags = (o: string, t?: string) => classifyCard(card("Test", o, t));

const TREASURE =
  'Create a Treasure token. (It\'s an artifact with "{T}, Sacrifice this token: Add one mana of any color.")';
const WARD =
  "Ward {2} (Whenever this creature becomes the target of a spell or ability an opponent controls, counter it unless that player pays {2}.)";

describe("sacrifice outlets", () => {
  it("does not count a card that only sacrifices itself", () => {
    expect(tags(TREASURE, "Sorcery").sacOutlet).toBe(false);
    expect(tags("{1}, {T}, Sacrifice Mind Stone: Draw a card.", "Artifact").sacOutlet).toBe(false);
    expect(
      tags("{T}, Sacrifice this artifact: Add one mana of any color.", "Artifact").sacOutlet,
    ).toBe(false);
  });

  it("still counts cards that sacrifice other permanents", () => {
    expect(tags("Sacrifice a creature: Add {C}{C}.", "Artifact").sacOutlet).toBe(true);
    expect(tags("Sacrifice another creature: Scry 1.", "Creature — Vampire").sacOutlet).toBe(true);
    expect(tags("{T}, Sacrifice a creature: Draw a card.", "Artifact").sacOutlet).toBe(true);
    expect(tags("{1}, Sacrifice an artifact: Draw a card.", "Artifact").sacOutlet).toBe(true);
  });
});

describe("drain and punisher", () => {
  it("does not call a tax punisher drain", () => {
    const remora = tags(
      "Cumulative upkeep {1}\nWhenever an opponent casts a noncreature spell, you may draw a card unless that player pays {4}.",
    );
    expect(remora.punisher).toBe(true);
    expect(remora.drain).toBe(false);
  });

  it("still calls a damaging punisher drain", () => {
    const t = tags(
      "Whenever an opponent casts a spell, this enchantment deals 1 damage to that player.",
    );
    expect(t.punisher).toBe(true);
    expect(t.drain).toBe(true);
    expect(tags("Each opponent loses 2 life.", "Sorcery").drain).toBe(true);
  });

  it("ignores Ward's reminder text", () => {
    const t = tags(`Flying\n${WARD}`, "Creature — Bird");
    expect(t.punisher).toBe(false);
    expect(t.drain).toBe(false);
  });
});
