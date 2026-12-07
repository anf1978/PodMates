// Mana Maelstrom's turn clocks: each player's cumulative turn time and the game's.
// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { render } from "../../ui/html";
import { endTurn, newGame, passTurn, start, summon, toggleOut, turnTime, undo } from "./state";
import { formatClock, tickClocks, turnTrackerView } from "./turn-tracker";
import type { MaelstromDeck } from "./state";

const deck = (name: string, spark: number): MaelstromDeck => ({
  name,
  player: name,
  commander: `${name}'s Commander`,
  spark,
  scores: {
    speed: spark,
    consistency: spark,
    versatility: spark,
    disruption: spark,
    powerLevel: spark,
  },
});
const decks = [deck("Ana", 7), deck("Ben", 5), deck("Cy", 6)];
const rng = () => 0.3;
const MIN = 60_000;

describe("turn clocks", () => {
  it("formats minutes and hours", () => {
    expect([0, 42_000, 12 * MIN + 5000, 63 * MIN + 20_000].map(formatClock)).toEqual([
      "0:00",
      "0:42",
      "12:05",
      "1:03:20",
    ]);
  });

  it("adds up each player's turns, from the Boon to End turn", () => {
    let game = summon(start(newGame("c1", "", decks)), 3, rng, 0);
    expect(turnTime(game, 0)).toEqual({ spent: 0, since: 0 });
    game = passTurn(game, 3, rng, 5 * MIN); // Ana: 5 minutes
    game = passTurn(game, 3, rng, 7 * MIN); // Ben: 2 minutes
    game = passTurn(game, 3, rng, 10 * MIN); // Cy: 3 minutes
    game = passTurn(game, 3, rng, 14 * MIN); // Ana again: 4 more
    expect(turnTime(game, 0)).toEqual({ spent: 9 * MIN, since: null });
    expect(turnTime(game, 1)).toEqual({ spent: 2 * MIN, since: 14 * MIN });
    expect(turnTime(game, 2)).toEqual({ spent: 3 * MIN, since: null });
    // Leaving during your turn stops your clock; taking a Boon back drops its running turn.
    expect(turnTime(toggleOut(game, 1, 15 * MIN), 1)).toEqual({ spent: 3 * MIN, since: null });
    expect(turnTime(undo(game), 1)).toEqual({ spent: 2 * MIN, since: null });
    expect(turnTime(endTurn(game, 16 * MIN), 1).spent).toBe(4 * MIN);
    // Turns saved before the clocks count nothing.
    const old = {
      ...game,
      turns: game.turns.map((t) => ({ ...t, startedAt: undefined, endedAt: undefined })),
    };
    expect(turnTime(old, 0)).toEqual({ spent: 0, since: null });
  });

  it("shows each player's clock and the game's on the tracker, counting the running turn", () => {
    let game = summon(start(newGame("c2", "", decks)), 3, rng, 0);
    game = passTurn(game, 3, rng, 5 * MIN);
    const host = document.createElement("div");
    render(turnTrackerView(game), host);
    tickClocks(host, 6 * MIN + 30_000);
    const pips = [...host.querySelectorAll(".mm-pip")].map(
      (li) => li.querySelector(".mm-clock")?.textContent,
    );
    expect(pips).toEqual(["5:00", "1:30", "0:00"]);
    expect(host.querySelector(".mm-turn-time")?.textContent?.trim()).toBe("Game time 6:30");
    expect(host.querySelectorAll(".mm-clock-running")).toHaveLength(2);
  });
});
