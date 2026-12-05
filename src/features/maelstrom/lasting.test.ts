// Mana Maelstrom: Boons that last until their player's next turn, the "Still in effect" strip and
// the Storm log's Boon popovers.
// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { BOONS, boonById } from "../../data/maelstrom-boons";
import { html, render } from "../../ui/html";
import type { Rng } from "./dice";
import type { DrawnBoon } from "./draw";
import { lastingView, logView } from "./game-log";
import { lastingEffects, lastingEnd } from "./lasting";
import { endTurn, newGame, passTurn, start, summon, toggleOut, type MaelstromDeck } from "./state";

/** A repeatable random source (mulberry32), as in maelstrom.test.ts. */
function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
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

describe("lasting Boons", () => {
  const decks = [deck("Ana", 7), deck("Ben", 4.5), deck("Cy", 5.5)];
  /** Ana deals `boon`, then the others play plain turns. */
  const withBoon = (boon: DrawnBoon) => {
    const rng = seeded(9);
    const g = summon(start(newGame("gl", "", decks)), 3, rng);
    return { ...g, turns: [{ ...g.turns[0], boon }] };
  };
  const play = (g: ReturnType<typeof start>) => passTurn(g, 3, seeded(10));
  /** Ana's Boons still in effect (the others draw at random and may hold lasting ones too). */
  const anas = (g: ReturnType<typeof start>) => lastingEffects(g).filter((e) => e.seat === 0);
  const ids = (g: ReturnType<typeof start>) => anas(g).map((e) => e.id);

  it("reads how long a Boon lasts from its text", () => {
    expect(lastingEnd(boonById("G26")!.text)).toBe("next");
    expect(lastingEnd(boonById("L18")!.text)).toBeNull();
    const through = BOONS.filter((b) => lastingEnd(b.text) === "through");
    expect(through.length).toBeGreaterThan(0);
    expect(BOONS.filter((b) => lastingEnd(b.text)).length).toBeGreaterThanOrEqual(20);
  });

  it("lists a Boon until its player's next turn, or through it", () => {
    const through = BOONS.find((b) => lastingEnd(b.text) === "through")!.id;
    // Not while it's the card on screen.
    let game = withBoon({ id: "G26" });
    expect(ids(game)).toEqual([]);
    game = play(game);
    expect(anas(game)).toEqual([{ seat: 0, id: "G26", end: "next", ifChosen: false }]);
    game = play(game);
    expect(ids(game)).toEqual(["G26"]);
    // Ana's next turn begins: it ends.
    expect(ids(play(game))).toEqual([]);
    game = withBoon({ id: through });
    game = play(play(play(game)));
    expect(ids(game)).toEqual([through]);
    expect(ids(endTurn(game))).toEqual([]);
    // A player who leaves takes their Boons with them; a choice is marked.
    expect(ids(toggleOut(play(withBoon({ id: "G26" })), 0))).toEqual([]);
    const bazaar = play(
      withBoon({ id: "X49", chooseOne: true, extras: [{ id: "G26" }, { id: "L18" }] }),
    );
    expect(anas(bazaar)).toEqual([{ seat: 0, id: "G26", end: "next", ifChosen: true }]);
  });

  it("shows them under the turn tracker", () => {
    const host = document.createElement("div");
    render(lastingView(play(withBoon({ id: "G26" }))), host);
    expect(host.querySelector("#mmLasting strong")?.textContent).toBe("Storm Anthem");
    expect(host.querySelector("#mmLasting small")?.textContent).toBe("Ana · until their next turn");
    const game = play(withBoon({ id: "G26" }));
    render(
      logView(game, () => html`<p class="card"></p>`),
      host,
    );
    const entries = [...host.querySelectorAll(".mm-log-btn")].map((b) => b.textContent?.trim());
    expect(entries[1]).toMatch(/Storm Anthem · still in effect$/);
    expect(entries[0]).not.toContain("still in effect");
    expect(host.querySelectorAll(".mm-log-pop .card")).toHaveLength(2);
  });
});
