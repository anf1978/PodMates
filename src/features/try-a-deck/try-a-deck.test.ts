// @vitest-environment happy-dom
import { afterEach, expect, it } from "vitest";
import {
  archetypeLabel,
  back,
  decksAt,
  initialNavigation,
  navigate,
  type SampleDeck,
} from "./state";
import { showTryADeck } from "./index";
import { closeAllModals } from "../../ui/modal";

afterEach(() => {
  closeAllModals();
  document.body.replaceChildren();
});

it("returns through nested release navigation without mutating earlier state", () => {
  const home = initialNavigation();
  const years = navigate(home, { view: "year-list" });
  const sets = navigate(years, { view: "set-list", year: 2011 });
  const decks = navigate(sets, { view: "set-decks", year: 2011, setName: "Commander" });
  expect(back(decks)).toEqual(sets);
  expect(back(back(back(decks)))).toEqual(home);
  expect(back(home)).toBe(home);
  expect(home.history).toEqual([]);
});

it("filters precons by both year and set without including curated namesakes", () => {
  const deck: SampleDeck = {
    key: "one",
    source: "precon",
    year: 2011,
    setName: "Commander",
    style: "Naya",
    archetype: "Voltron",
    flavorName: "Example",
    tagline: "",
    commander: "Uril, the Miststalker",
    decklist: "1 Sol Ring",
  };
  expect(
    decksAt([deck, { ...deck, year: 2012 }, { ...deck, source: "curated" }], {
      view: "set-decks",
      year: 2011,
      setName: "Commander",
    }),
  ).toEqual([deck]);
});

it("does not render a completed library into a newer dialog after the first closes", async () => {
  let release!: (decks: SampleDeck[]) => void;
  const pending = new Promise<SampleDeck[]>((resolve) => {
    release = resolve;
  });
  const first = showTryADeck({ load: () => pending, select: () => {} });
  const original = document.getElementById("tadOverlay");
  await showTryADeck({ load: async () => [], select: () => {} });
  const replacement = document.getElementById("tadOverlay");
  release([]);
  await first;
  expect(original?.isConnected).toBe(false);
  expect(document.getElementById("tadOverlay")).toBe(replacement);
  expect(replacement?.textContent).toContain("Browse by archetype");
});

it("lists showcase decks under their own home card, and shows the card only when there are some", async () => {
  const base: SampleDeck = {
    key: "curated",
    source: "curated",
    style: "Simic Combo",
    archetype: "Combo",
    flavorName: "Plain example",
    tagline: "",
    commander: "Kinnan, Bonder Prodigy",
    decklist: "1 Sol Ring",
  };
  const showcase = { ...base, key: "show", flavorName: "Siege Winner", showcase: true };
  expect(decksAt([base, showcase], { view: "showcase-decks" })).toEqual([showcase]);
  await showTryADeck({ load: async () => [base], select: () => {} });
  expect(document.querySelector(".tad-category-card-showcase")).toBeNull();
  closeAllModals();
  await showTryADeck({ load: async () => [base, showcase], select: () => {} });
  document.querySelector<HTMLButtonElement>(".tad-category-card-showcase")!.click();
  await Promise.resolve();
  const names = [...document.querySelectorAll(".tad-name")].map((el) => el.textContent);
  expect(names).toEqual(["Siege Winner"]);
  expect(document.querySelector(".tad-style")!.textContent).toContain("showcase");
});

it("shows archetype names in UK English sentence case", () => {
  expect(archetypeLabel("Goodstuff & Multicolor Value")).toBe("Goodstuff and multicolour value");
  expect(archetypeLabel("Blink & ETB Value")).toBe("Blink and ETB value");
  expect(archetypeLabel("Voltron")).toBe("Voltron");
});
