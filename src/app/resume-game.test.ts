// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { resumeGuildsGame } from "../features/guilds";
import {
  newGame as newGuilds,
  start as startGuilds,
  type GuildSeat,
} from "../features/guilds/state";
import { saveGame as saveGuilds } from "../features/guilds/storage";
import { resumeMaelstromGame } from "../features/maelstrom";
import { newGame, saveGame, start, type MaelstromDeck } from "../features/maelstrom/state";
import { rememberGame, savedGames } from "../services/saved-games";
import { closeTryADeckModal } from "../ui/tad-modal";

const deck = (player: string): MaelstromDeck => ({
  name: `${player}'s deck`,
  player,
  commander: "Kinnan, Bonder Prodigy",
  spark: 5,
  scores: { speed: 5, consistency: 5, versatility: 5, disruption: 5, powerLevel: 5 },
});
const seat = (player: string): GuildSeat => ({
  name: `${player}'s deck`,
  player,
  commander: "Kinnan, Bonder Prodigy",
  spark: 5,
  colors: "GU",
  traits: ["creatures"],
});

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = `<div id="resumeGameArea"></div>`;
});
afterEach(() => {
  document.getElementById("tadCloseBtn")?.click();
  closeTryADeckModal();
});

it("reopens both games from this device with their own decks, after the app was closed", async () => {
  saveGame(localStorage, start(newGame("g", "Night", [deck("Ana"), deck("Ben")])));
  expect(await resumeMaelstromGame("g")).toBe(true);
  expect(document.querySelector(".mm-modal")?.textContent).toContain("Ana");
  closeTryADeckModal();
  saveGuilds(localStorage, startGuilds(newGuilds("g", "Night", [seat("Cy"), seat("Dee")])));
  expect(await resumeGuildsGame("g")).toBe(true);
  expect(document.querySelector(".wg-modal")?.textContent).toContain("Cy");
  expect(await resumeMaelstromGame("gone")).toBe(false);
});

it("offers each game still going, and drops one that can't be opened", async () => {
  await import("./resume-game");
  const area = document.getElementById("resumeGameArea")!;
  expect(area.querySelector(".resume-bar")).toBeNull();
  rememberGame({ kind: "maelstrom", key: "broken", title: "Friday night" });
  expect(area.textContent).toContain("Mana Maelstrom is still going");
  expect(area.textContent).toContain("Friday night");
  area.querySelector("button")!.click();
  await vi.waitFor(() => expect(savedGames()).toEqual([]));
  expect(area.querySelector(".resume-bar")).toBeNull();
});
