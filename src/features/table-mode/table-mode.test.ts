// Table mode: turn order, clocks, players leaving, undo, saving, and the screen itself.
// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { savedGames } from "../../services/saved-games";
import { turnTimeOf } from "../../services/table-turns";
import { closeTryADeckModal } from "../../ui/tad-modal";
import { mountLaunch, openTableMode, resumeTableMode, type TableStart } from "./index";
import {
  activeSeat,
  begin,
  canUndo,
  endTurn,
  gameTurn,
  gameLength,
  loadGame,
  newGame,
  saveGame,
  toggleOut,
  undo,
} from "./state";

const seat = (player: string) => ({ player, name: `${player}'s deck`, commander: "Krenko" });
const from: TableStart = {
  key: "g1",
  title: "Friday",
  seats: ["Ana", "Ben", "Cy"].map(seat),
  battle: { id: 7 },
};
const MIN = 60000;
const click = (selector: string): void =>
  document.querySelector<HTMLButtonElement>(selector)!.click();

beforeEach(() => localStorage.clear());
afterEach(() => {
  closeTryADeckModal();
  document.body.replaceChildren();
});

it("goes round in the chosen order and counts each player's time", () => {
  let game = begin(newGame(from), [2, 0, 1], 0);
  expect(game.seats.map((s) => s.player)).toEqual(["Cy", "Ana", "Ben"]);
  expect([activeSeat(game), gameTurn(game)]).toEqual([0, 1]);
  game = endTurn(game, 2 * MIN);
  game = endTurn(game, 5 * MIN);
  expect([activeSeat(game), gameTurn(game)]).toEqual([2, 1]);
  game = endTurn(game, 6 * MIN);
  expect([activeSeat(game), gameTurn(game)]).toEqual([0, 2]);
  expect(turnTimeOf(game, 1)).toEqual({ spent: 3 * MIN, since: null });
  expect(gameLength(game, 62 * MIN)).toEqual({ turns: 2, minutes: 62 });
});

it("undoes an early End turn without losing the time", () => {
  let game = begin(newGame(from), [0, 1, 2], 0);
  expect(canUndo(game)).toBe(false);
  game = undo(endTurn(game, MIN));
  expect(activeSeat(game)).toBe(0);
  expect(turnTimeOf(game, 0)).toEqual({ spent: 0, since: 0 });
});

it("skips players who are out, moves on when they leave on their own turn, and stops at one player", () => {
  let game = begin(newGame(from), [0, 1, 2], 0);
  game = toggleOut(game, 0, MIN);
  expect(activeSeat(game)).toBe(1);
  expect(canUndo(game)).toBe(false);
  game = endTurn(endTurn(game, 2 * MIN), 3 * MIN);
  expect([activeSeat(game), gameTurn(game)]).toEqual([1, 2]);
  const left = toggleOut(game, 2, 4 * MIN);
  expect(activeSeat(left)).toBeNull();
  // Taken out by mistake: the game goes on.
  expect(activeSeat(toggleOut(left, 2, 5 * MIN))).toBe(2);
});

it("comes back only for the same decks", () => {
  saveGame(localStorage, begin(newGame(from), [1, 0, 2]));
  expect(loadGame(localStorage, from)?.turns).toHaveLength(1);
  expect(
    loadGame(localStorage, { ...from, seats: [...from.seats.slice(1), seat("Dee")] }),
  ).toBeNull();
  localStorage.setItem("pm-table:g1", '{"version":1,"seats":[]}');
  expect(resumeTableMode("g1", vi.fn())).toBe(false);
});

it("plays from the launch button to Battle over, and resumes after closing", () => {
  const area = document.body.appendChild(document.createElement("div"));
  const over = vi.fn();
  let table: TableStart | null = null;
  const refresh = mountLaunch(area, {
    table: () => table,
    open: (start) => openTableMode(start, over),
  });
  expect(area.querySelector("button")).toBeNull();
  table = from;
  refresh();
  click("#tableModeBtn");
  click("[data-order-seat='1']");
  expect(document.querySelector<HTMLButtonElement>("#tmBeginBtn")!.disabled).toBe(true);
  // The last player takes the last place.
  click("[data-order-seat='0']");
  click("#tmBeginBtn");
  expect(document.querySelector(".tm-who")!.textContent!.trim()).toBe("Ben's turn");
  click("#tmEndTurnBtn");
  click("#tadCloseBtn");
  expect(savedGames()).toMatchObject([{ kind: "table", key: "g1", title: "Friday" }]);
  expect(resumeTableMode("g1", over)).toBe(true);
  expect(document.querySelector(".tm-who")!.textContent!.trim()).toBe("Ana's turn");
  click("#tmOutBtn");
  click("[data-out-seat='1']");
  click("#tmOutDoneBtn");
  expect(document.querySelector(".tm-out")!.textContent).toContain("Ana");
  click("#tmOverBtn");
  expect(over).toHaveBeenCalledWith({ id: 7 }, { turns: 1, minutes: 0 }, expect.any(Function));
  expect(document.querySelector("#tadOverlay")).toBeNull();
  over.mock.calls[0][2]();
  expect(document.querySelector(".tm-who")!.textContent!.trim()).toBe("Cy's turn");
});
