// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import type { BracketResult } from "../../../engine/brackets.ts";
import { deckColors } from "../../../ui/deck-colors.ts";
import { keyPiecesAnswer } from "./previews.ts";
import { playReveal, shouldPlayReveal } from "./reveal.ts";
import { shareAltText } from "./share-image.ts";
import { bracketParts } from "../../../ui/bracket-crest.ts";
import { renderTitleCard, type DeckStory } from "./title-card.ts";

vi.mock("../../../services/card-art.ts", () => ({
  fetchCardImageUrl: vi.fn(async (name: string) => (name === "No Art" ? null : "https://x/a.jpg")),
  artCredit: (names: string[]) => (names.includes("No Art") ? "" : "Art by Ann <b>"),
}));

const story = (over: Partial<DeckStory> = {}): DeckStory => ({
  deckName: "Bears <i>",
  commanders: ["Boss <b>"],
  colors: ["G"],
  bracket: { bracket: "3 (Clash)" } as BracketResult,
  winCon: undefined,
  spark: 4.56,
  ...over,
});

afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

describe("title card", () => {
  const page = () =>
    (document.body.innerHTML = `<div id="titleCardArt"></div><div id="titleCardText"></div>
      <div id="titleCardJumps"></div><div id="titleCardCredit"></div>`);
  const text = (id: string) => document.getElementById(id)!.textContent;

  it("shows names as text, then the art with its artist", async () => {
    page();
    renderTitleCard(story());
    expect(text("titleCardText")).toContain("Bears <i>");
    expect(text("titleCardText")).toContain("Clash");
    const numerals = [...document.querySelectorAll(".tc-jump-num")].map((el) => el.textContent);
    expect(numerals).toEqual(["I", "II", "III"]);
    await vi.waitFor(() => expect(text("titleCardCredit")).toContain("Art by Ann <b>"));
    expect(document.querySelectorAll("#titleCardArt img")).toHaveLength(1);
  });
  it("drops the art of a deck that a newer chart replaced", async () => {
    page();
    renderTitleCard(story());
    renderTitleCard(story({ commanders: ["No Art"] }));
    await new Promise((resolve) => setTimeout(resolve));
    expect(document.querySelector("#titleCardArt img")).toBeNull();
    expect(text("titleCardCredit")).toBe("");
  });
  it("splits a bracket's number from its name", () => {
    expect(bracketParts("3 (Clash)")).toEqual({ number: "3", name: "Clash" });
    expect(bracketParts("1–2 (Exhibition / Battlecruiser)")).toEqual({
      number: "1–2",
      name: "Exhibition / Battlecruiser",
    });
    expect(bracketParts("5")).toEqual({ number: "5", name: "" });
  });
});

it("orders deck colours and gives colourless decks their own", () => {
  expect(deckColors(["GW", "R"])).toEqual(["W", "R", "G"]);
  expect(deckColors(["", null])).toEqual(["C"]);
});

it("answers Key Pieces with its most telling count", () => {
  const agg = { detectedCombos: [], infiniteLoopTwoCard: [], comboNear: [], gameChangers: [] };
  type Agg = Parameters<typeof keyPiecesAnswer>[0];
  const near = [{}] as unknown as Agg["comboNear"];
  expect(keyPiecesAnswer(agg)).toBe("No combos");
  expect(keyPiecesAnswer({ ...agg, gameChangers: ["a", "b"] })).toBe("2 Game Changers");
  expect(keyPiecesAnswer({ ...agg, comboNear: near })).toBe("1 card would complete a combo");
  expect(keyPiecesAnswer({ ...agg, comboNear: near, detectedCombos: ["x"] })).toBe("1 combo");
});

it("describes the deck card for screen readers", () => {
  const scores = { speed: 1, consistency: 2, versatility: 3, disruption: 4, powerLevel: 5 };
  expect(shareAltText({ story: story(), scores, credit: "", date: new Date(2026, 11, 27) })).toBe(
    "Deck card for Bears <i>: Bracket 3 (Clash), Spark 4.6. Speed 1.0, Consistency 2.0, Versatility 3.0, Venom 4.0, Power Level 5.0. Charted 27 Dec 2026.",
  );
});

describe("the charting moment", () => {
  it("ends once by itself, or at a tap, and does not repeat for the same commander", () => {
    vi.useFakeTimers();
    const done = vi.fn();
    expect(shouldPlayReveal(["Boss"])).toBe(true);
    playReveal(["Boss"], ["G"], done);
    expect(shouldPlayReveal(["Boss"])).toBe(false);
    vi.runAllTimers();
    expect(done).toHaveBeenCalledTimes(1);
    expect(document.querySelector(".rv")).toBeNull();

    playReveal(["Other"], ["G"], done);
    document.querySelector(".rv")!.dispatchEvent(new Event("pointerdown"));
    expect(done).toHaveBeenCalledTimes(2);
    vi.runAllTimers();
    expect(done).toHaveBeenCalledTimes(2);
  });
  it("never plays without a commander", () => {
    expect(shouldPlayReveal([])).toBe(false);
  });
});
