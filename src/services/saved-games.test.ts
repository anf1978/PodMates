// @vitest-environment happy-dom
import { beforeEach, expect, it } from "vitest";
import { forgetGame, rememberGame, savedGames } from "./saved-games";

const HOUR = 3_600_000;
beforeEach(() => localStorage.clear());

it("lists games newest first and forgets a finished one with its save", () => {
  localStorage.setItem("pm-guilds:a", "{}");
  rememberGame({ kind: "guilds", key: "a", title: "Friday" }, 1000);
  rememberGame({ kind: "maelstrom", key: "a", title: "Friday" }, 2000);
  expect(savedGames(3000).map((g) => g.kind)).toEqual(["maelstrom", "guilds"]);
  forgetGame("guilds", "a");
  expect(savedGames(3000).map((g) => g.kind)).toEqual(["maelstrom"]);
  expect(localStorage.getItem("pm-guilds:a")).toBeNull();
});

it("clears out games untouched for two days, and survives damaged storage", () => {
  localStorage.setItem("pm-maelstrom:old", "{}");
  rememberGame({ kind: "maelstrom", key: "old", title: "" }, 0);
  expect(savedGames(49 * HOUR)).toEqual([]);
  expect(localStorage.getItem("pm-maelstrom:old")).toBeNull();
  localStorage.setItem("pm-open-games", "{oops");
  expect(savedGames()).toEqual([]);
});
