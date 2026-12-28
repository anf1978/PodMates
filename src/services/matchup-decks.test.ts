import { expect, it } from "vitest";
import { buildLookupIndexes } from "../cards/lookup";
import type { CardRecord } from "../cards/tuple";
import type { AnalysisInput } from "./deck-analysis";
import { findSameDeck } from "./matchup-decks";

const card = (n: string, t: string) =>
  ({ n, t, o: "", c: "", ci: "G", m: 1, p: "", r: "common", g: false, b: false }) as CardRecord;

const cards = [
  card("Forest", "Basic Land — Forest"),
  card("Llanowar Elves", "Creature — Elf Druid"),
  card("Lathril, Blade of the Elves", "Legendary Creature — Elf Noble"),
  card("Marwyn, the Nurturer", "Legendary Creature — Elf Druid"),
];
const input = {
  context: { cards },
  indexes: buildLookupIndexes(cards),
  detectCommander: () => [],
} as unknown as AnalysisInput;

it("finds the saved deck with the same cards and commander, however its list is written", () => {
  const list = "1 Lathril, Blade of the Elves\n1 Marwyn, the Nurturer\n1 Llanowar Elves\n30 Forest";
  const lathril = "Lathril, Blade of the Elves";
  const typed = {
    id: "typed",
    commander: lathril,
    list: "20 Forest\n10x forest\n1 llanowar elves\n1 Marwyn, the Nurturer\n\nCommander\n1 Lathril, Blade of the Elves",
  };
  const edited = { id: "edited", commander: lathril, list: list.replace("30", "29") };
  const other = { id: "other", commander: "Marwyn, the Nurturer", list };
  const deck = { commander: lathril, list };
  expect(findSameDeck(deck, [edited, other, typed], input)?.id).toBe("typed");
  expect(findSameDeck(deck, [edited, other], input)).toBeNull();
  expect(findSameDeck({ commander: "", list: "" }, [typed], input)).toBeNull();
});
