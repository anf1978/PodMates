// The front page's shelf of newest decks.
// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const saved = vi.hoisted(() => ({ decks: {} as Record<string, object> }));
vi.mock("../../services/saved-decks", () => ({ loadSavedDecks: () => saved.decks }));

import { renderShelf } from "./shelf";

const deck = (commander: string, savedAt: number, deckName = "") => ({
  commander,
  savedAt,
  deckName,
});
const shelf = () => document.getElementById("deckShelf")!;
const cards = (root: string) =>
  [...document.querySelectorAll(`${root} pm-art`)].map((el) => el.getAttribute("card"));

beforeEach(() => {
  document.body.innerHTML =
    '<div id="frontArt"></div><div id="deckShelf"></div><button id="sampleBtn"></button>';
});
afterEach(() => document.body.replaceChildren());

it("shows the four newest decks and loads the one pressed", () => {
  saved.decks = Object.fromEntries(
    ["A", "B", "C", "D", "E"].map((name, i) => [name, deck(name, i, i === 4 ? "My pile" : "")]),
  );
  const load = vi.fn();
  renderShelf(load);
  expect(cards("#deckShelf")).toEqual(["E", "D", "C", "B"]);
  expect(cards("#frontArt")).toEqual(["E", "D", "C"]);
  const newest = shelf().querySelector<HTMLButtonElement>("[data-shelf-deck]")!;
  expect(newest.textContent).toContain("My pile");
  newest.click();
  expect(load).toHaveBeenCalledWith("E");
});

it("offers two ways to begin without decks, and leaves the header plain", () => {
  saved.decks = {};
  const opened = vi.fn();
  document.getElementById("sampleBtn")!.addEventListener("click", opened);
  renderShelf(vi.fn());
  expect(cards("#frontArt")).toEqual([]);
  shelf().querySelector("button")!.click();
  expect(opened).toHaveBeenCalled();
});
