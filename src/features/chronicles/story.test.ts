// The journal's story cards, the art winner picker and the picture to share.
// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { html, render } from "../../ui/html";
import { drawBattle, openBattlePicture, pictureText } from "./battle-picture";
import { winnerTemplate } from "./dialogs";
import type { Chronicle, ChroniclesState } from "./state";
import { historyTemplate, PAGE } from "./view";

const deck = (commander: string, player: string) => ({ commander, player, uid: null, spark: 5 });
const battle = (extra: Partial<Chronicle> = {}) =>
  ({
    id: "b1",
    gatheringTitle: "Friday night",
    date: "27 December 2026, 21:14",
    decks: [deck("Uril", "<b>Ann</b>"), deck("Riku", "Bea"), deck("Nahiri", "Cy")],
    ...extra,
  }) as Chronicle;
const state = (entries: Chronicle[]): ChroniclesState =>
  ({ entries, uid: "me" }) as ChroniclesState;
const actions = { edit: vi.fn(), remove: vi.fn(), winner: vi.fn(), share: vi.fn(), more: vi.fn() };

let page: HTMLElement;
const show = (entries: Chronicle[], limit?: number) =>
  render(historyTemplate(state(entries), actions, limit), page);
const art = () =>
  [...page.querySelectorAll(".chron-art pm-art")].map((el) => el.getAttribute("card"));

beforeEach(() => {
  vi.clearAllMocks();
  page = document.createElement("div");
  document.body.append(page);
});
afterEach(() => document.body.replaceChildren());

it("gives the winner the picture and lists the others below it", () => {
  show([battle({ winnerDeck: 1 })]);
  expect(art()).toEqual(["Riku"]);
  expect(page.querySelector(".chronicles-won b")!.textContent).toBe("Won by Riku (Bea)");
  const others = [...page.querySelectorAll(".chron-decks strong")].map((el) => el.textContent);
  expect(others).toEqual(["Uril", "Nahiri"]);
  expect(page.querySelector(".chronicles-date")!.textContent!.trim()).toBe(
    "27 December 2026, 21:14",
  );
  const timed = battle({ winnerDeck: 1, gameTurns: 9, gameMinutes: 62 });
  show([timed]);
  expect(page.querySelector(".chronicles-date")!.textContent).toContain("9 turns · 1 h 02 min");
  expect(pictureText(timed).fun).toBe("9 turns · 1 h 02 min");
  // Podmates' names are text, never markup.
  expect(page.querySelector(".chron-decks small")!.textContent).toBe("<b>Ann</b> · Spark 5.0");
});

it("shares the picture between every deck when nobody won", () => {
  show([battle({ winnerDeck: -1 })]);
  expect(art()).toEqual(["Uril", "Riku", "Nahiri"]);
  expect(page.querySelectorAll(".chron-decks li")).toHaveLength(3);
});

it("draws the fun rating as stars and quotes the best moment", () => {
  show([
    battle({ feedbackResponses: [{ fun: 3, bestMoment: "Turn nine!" }, { fun: 4 }] as never }),
  ]);
  const stars = page.querySelector<HTMLElement>(".chron-stars")!;
  expect(stars.style.getPropertyValue("--fill")).toBe("70%");
  expect(page.querySelector(".chronicles-ratings")!.textContent).toContain("Fun: 3.5/5");
  expect(page.querySelector("blockquote")!.textContent).toBe("Turn nine!");
});

it("lets anyone share a battle, but only its players change it", () => {
  show([battle({ participants: ["someone-else"] })]);
  expect(page.querySelector("[data-chron=edit]")).toBeNull();
  page.querySelector<HTMLButtonElement>("[data-chron=share]")!.click();
  expect(actions.share).toHaveBeenCalledWith("b1");
});

it("opens with the newest battles and offers the rest", () => {
  show(Array.from({ length: PAGE + 3 }, (_, i) => battle({ id: `b${i}` })));
  expect(page.querySelectorAll(".chronicles-entry")).toHaveLength(PAGE);
  const more = page.querySelector<HTMLButtonElement>(".chron-more")!;
  expect(more.textContent).toContain("(3)");
  more.click();
  expect(actions.more).toHaveBeenCalled();
  show([battle()]);
  expect(page.querySelector(".chron-more")).toBeNull();
});

it("picks the winner from the decks' art", () => {
  const pick = vi.fn();
  render(html`${winnerTemplate(battle({ winnerDeck: 0 }), vi.fn(), pick)}`, page);
  const tiles = [...page.querySelectorAll<HTMLButtonElement>(".deck-tile[data-winner]")];
  expect(tiles.map((tile) => tile.querySelector("pm-art")!.getAttribute("card"))).toEqual([
    "Uril",
    "Riku",
    "Nahiri",
  ]);
  expect(tiles[0]!.getAttribute("aria-pressed")).toBe("true");
  tiles[2]!.click();
  expect(pick).toHaveBeenCalledWith(2);
});

it("puts the battle into words for the picture", () => {
  const won = pictureText(
    battle({ winnerDeck: 1, feedbackResponses: [{ fun: 4, bestMoment: "Turn nine!" }] as never }),
  );
  expect(won).toMatchObject({
    result: "Won by",
    title: "Riku",
    byline: "Bea · Friday night",
    fun: "Fun: 4.0 out of 5",
    quote: "“Turn nine!”",
  });
  expect(pictureText(battle())).toMatchObject({ result: "The battle", title: "Friday night" });
  expect(pictureText(battle({ winnerDeck: -1 })).result).not.toBe("The battle");
});

it("opens the picture with the same words for screen readers, art or none", () => {
  openBattlePicture(battle({ winnerDeck: 1 }));
  const canvas = document.querySelector("#battlePictureOverlay canvas")!;
  expect(canvas.getAttribute("aria-label")).toContain("Won by Riku");
  expect(() => drawBattle(canvas as HTMLCanvasElement, battle(), new Map())).not.toThrow();
});
