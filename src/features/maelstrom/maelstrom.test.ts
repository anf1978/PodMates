// Mana Maelstrom: catalogue shape, tier bands, dice, Boon draws and the turn cycle.
// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import { BOONS, boonById } from "../../data/maelstrom-boons";
import { closeTryADeckModal } from "../../ui/tad-modal";
import { diceIn, rollCall, textParts, type Rng } from "./dice";
import { boonWeight, drawBoon, eyeOfTheStorm } from "./draw";
import { mountLaunch } from "./index";
import { maelstromView } from "./view";
import { turnTrackerView } from "./turn-tracker";
import { render } from "../../ui/html";
import { openMaelstrom } from "./maelstrom-screen";
import {
  activeSeat,
  currentRound,
  endTurn,
  enterEyeRoll,
  gameTurn,
  loadGame,
  newGame,
  nextSeat,
  passTurn,
  phase,
  saveGame,
  start,
  summon,
  toggleOut,
  turnProgress,
  undo,
  type MaelstromDeck,
} from "./state";
import { pressure, readTier, rollTier, tierOdds } from "./tiers";

/** A repeatable random source (mulberry32). */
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
const fixed =
  (...values: number[]): Rng =>
  () =>
    values.length > 1 ? values.shift()! : values[0];

const scores = (v: number) => ({
  speed: v,
  consistency: v,
  versatility: v,
  disruption: v,
  powerLevel: v,
});
const deck = (
  name: string,
  spark: number,
  over: Partial<ReturnType<typeof scores>> = {},
): MaelstromDeck => ({
  name,
  player: name,
  commander: `${name}'s Commander`,
  spark,
  scores: { ...scores(spark), ...over },
});

afterEach(() => {
  closeTryADeckModal();
  document.body.innerHTML = "";
});

describe("catalogue", () => {
  it("has 50 Boons per tier with unique ids and names", () => {
    for (const tier of ["lesser", "generous", "extravagant"] as const)
      expect(BOONS.filter((b) => b.tier === tier)).toHaveLength(50);
    expect(new Set(BOONS.map((b) => b.id)).size).toBe(150);
    expect(new Set(BOONS.map((b) => b.name)).size).toBe(150);
  });

  it("uses dice from d3 to d100 only, and mythics only in the Extravagant tier", () => {
    const dice = new Set(BOONS.flatMap((b) => diceIn(b.text)));
    for (const die of dice)
      expect(["d3", "d4", "d6", "d8", "d10", "d12", "d20", "d100"]).toContain(die);
    expect(dice.has("d100")).toBe(true);
    expect(BOONS.filter((b) => b.mythic).every((b) => b.tier === "extravagant")).toBe(true);
    expect(BOONS.filter((b) => b.mythic).length).toBeGreaterThanOrEqual(8);
    expect(boonById("X50")?.special).toBe("eye");
    expect(boonById("X49")?.special).toBe("bazaar");
  });
});

describe("tiers", () => {
  it("weighs the mana gap more than the Spark gap, each counting in full at 6 mana and 2.5 Spark", () => {
    expect(pressure(0, null)).toBe(0);
    expect(pressure(2.5, null)).toBe(0.4);
    expect(pressure(5, 0)).toBe(0.4);
    expect(pressure(0, 6)).toBe(0.6);
    expect(pressure(1.25, 3)).toBe(0.5);
    expect(pressure(3, 9)).toBe(1);
  });

  it("slides the tier odds with the pressure, and they always add up", () => {
    const pct = (p: number) => Object.values(tierOdds(p)).map((v) => Math.round(v * 100));
    expect(pct(0)).toEqual([70, 25, 5]);
    expect(pct(0.3)).toEqual([55, 37, 8]);
    expect(pct(0.5)).toEqual([45, 45, 10]);
    expect(pct(1)).toEqual([10, 50, 40]);
    for (let p = 0; p <= 1; p += 0.05) {
      const sum = Object.values(tierOdds(p)).reduce((a, b) => a + b, 0);
      expect(sum).toBeCloseTo(1, 9);
    }
  });

  it("rolls the tier with those odds", () => {
    const odds = tierOdds(0.5);
    expect([0, 0.44, 0.46, 0.89, 0.91, 0.999999].map((r) => rollTier(odds, () => r))).toEqual([
      "lesser",
      "lesser",
      "generous",
      "generous",
      "extravagant",
      "extravagant",
    ]);
    // A tier with no chance is never rolled, even at the very top of the roll.
    expect(rollTier({ lesser: 0.5, generous: 0.5, extravagant: 0 }, () => 0.9999999)).toBe(
      "generous",
    );
    const rng = seeded(1);
    const counts = { lesser: 0, generous: 0, extravagant: 0 };
    for (let i = 0; i < 4000; i++) counts[rollTier(tierOdds(1), rng)]++;
    expect(counts.extravagant / 4000).toBeCloseTo(0.4, 1);
    expect(counts.lesser / 4000).toBeCloseTo(0.1, 1);
  });

  it("measures the deck gap against the strongest deck and the mana gap against the most mana", () => {
    const reading = readTier({ seat: 0, spark: 4, scores: scores(4) }, 2, [
      { seat: 1, spark: 6.5, scores: { ...scores(6), disruption: 9 }, lastMana: 3 },
      { seat: 2, spark: 5, scores: scores(5), lastMana: 8 },
    ]);
    expect(reading).toMatchObject({
      deckGap: 2.5,
      manaGap: 6,
      pressure: 1,
      sparkLeader: 1,
      manaLeader: 2,
      weakestAxis: "disruption",
    });
    expect(reading.favoured).toContain("removal");
  });

  it("gives the strongest deck, ahead on mana, the leader's odds", () => {
    const reading = readTier({ seat: 0, spark: 7, scores: scores(7) }, 6, [
      { seat: 1, spark: 5, scores: scores(5), lastMana: 4 },
    ]);
    expect(reading).toMatchObject({ pressure: 0, deckGap: 0, manaGap: 0, weakestAxis: null });
    expect(reading.odds.lesser).toBe(0.7);
  });
});

describe("dice", () => {
  it("names the real dice to roll, each once, and keeps them in the text", () => {
    expect(diceIn("-{d3}/-{d3} and {d6}")).toEqual(["d3", "d6"]);
    expect(rollCall(["d4"])).toBe("Roll a d4.");
    expect(rollCall(["d4", "d20"])).toBe("Roll a d4 and a d20.");
    expect(rollCall([])).toBe("");
    expect(textParts("A creature gets -{d3}/-{d3}.")).toEqual([
      "A creature gets -",
      { die: "d3" },
      "/-",
      { die: "d3" },
      ".",
    ]);
  });
});

describe("drawing Boons", () => {
  it("weights favoured families double and mythics lower", () => {
    const mythic = boonById("X43")!;
    const common = boonById("X1")!;
    expect(boonWeight(common, [])).toBe(3);
    expect(boonWeight(common, ["mana"])).toBe(6);
    expect(boonWeight(mythic, [])).toBe(1);
  });

  it("never repeats a Boon for a player until the tier is used up", () => {
    const seen = new Set<string>();
    const rng = seeded(7);
    for (let i = 0; i < 50; i++) drawBoon("lesser", [], seen, rng);
    expect(seen.size).toBe(50);
  });

  it("Grand Bazaar adds two Generous Boons; Eye of the Storm waits for the player's d100", () => {
    const pickLast = 0.999999;
    // The last Extravagant Boon is X50 (Eye of the Storm).
    const eye = drawBoon("extravagant", [], new Set(), fixed(pickLast));
    expect(eye).toEqual({ id: "X50", awaitingRoll: true });
    const tier = (d100: number) => {
      const done = eyeOfTheStorm(eye, d100, [], new Set(["X50"]), fixed(pickLast));
      expect(done.awaitingRoll).toBeUndefined();
      expect(done.roll).toBe(d100);
      expect(done.extras?.some((e) => boonById(e.id)?.special)).toBe(false);
      return [done.extras?.map((e) => boonById(e.id)?.tier), done.chooseOne];
    };
    expect(tier(60)).toEqual([["generous", "generous"], undefined]);
    expect(tier(61)).toEqual([["extravagant", "extravagant"], true]);
    expect(tier(96)).toEqual([["extravagant", "extravagant"], undefined]);
    const bazaar = drawBoon("extravagant", [], new Set(["X50"]), fixed(pickLast));
    expect(bazaar.id).toBe("X49");
    expect(bazaar.extras?.map((e) => boonById(e.id)?.tier)).toEqual(["generous", "generous"]);
  });
});

describe("game", () => {
  const decks = [deck("Ana", 7), deck("Ben", 4.5), deck("Cy", 5.5)];

  it("cycles upkeeps, deals each Boon and counts rounds", () => {
    let game = start(newGame("g1", "Friday", decks));
    const rng = seeded(3);
    expect(phase(game)).toBe("upkeep");
    expect(activeSeat(game)).toBe(0);
    game = summon(game, 5, rng);
    // The Boon is dealt (the table plays the stack); Ben's upkeep comes up only when Ana ends her turn.
    expect(phase(game)).toBe("turn");
    expect(activeSeat(game)).toBe(0);
    expect(summon(game, 1, rng)).toBe(game);
    game = endTurn(game);
    expect(activeSeat(game)).toBe(1);
    game = summon(game, 1, rng);
    // Ben trails Ana by 2.5 Spark and 4 mana: Extravagant is a 28% chance.
    expect(game.turns[1].reading.pressure).toBe(0.8);
    expect(game.turns[1].reading.odds.extravagant).toBeCloseTo(0.28);
    expect(game.turns[1].reading.sparkLeader).toBe(0);
    game = undo(game);
    expect(game.turns).toHaveLength(1);
    game = endTurn(summon(game, 1, rng));
    game = toggleOut(game, 2);
    expect(activeSeat(game)).toBe(0);
    expect(currentRound(game)).toBe(2);
  });

  it("counts a game turn once every player still in has ended theirs", () => {
    const rng = seeded(4);
    const marks = (g: ReturnType<typeof start>) => turnProgress(g).map((p) => p.mark);
    const play = (g: ReturnType<typeof start>) => endTurn(summon(g, 3, rng));
    let game = start(newGame("g4", "", decks));
    expect(gameTurn(game)).toBe(1);
    expect(marks(game)).toEqual(["now", "waiting", "waiting"]);
    game = play(game);
    expect(marks(game)).toEqual(["done", "now", "waiting"]);
    game = play(game);
    // Cy's Boon is dealt, but the game turn holds until Cy ends their turn.
    game = summon(game, 3, rng);
    expect(gameTurn(game)).toBe(1);
    expect(marks(game)).toEqual(["done", "done", "now"]);
    game = endTurn(game);
    expect(gameTurn(game)).toBe(2);
    expect(marks(game)).toEqual(["now", "waiting", "waiting"]);
    // A player who leaves drops off the tracker, and the turn still ends with the last one in.
    game = toggleOut(game, 2);
    game = play(play(game));
    expect(gameTurn(game)).toBe(3);
    expect(turnProgress(game).map((p) => p.seat)).toEqual([0, 1]);
    // Leaving during your own turn ends it.
    game = summon(game, 3, rng);
    game = toggleOut(game, 0);
    expect(game.turns.at(-1)?.ended).toBe(true);
    // When the storm passes, the tracker keeps the last turn played and nobody is up (Ben never
    // got to play turn 3).
    expect(phase(game)).toBe("over");
    expect(gameTurn(game)).toBe(3);
    expect(marks(game)).toEqual(["waiting"]);
    // A game saved before End turn existed (no "ended") counts its turns as ended.
    const mid = summon(start(newGame("g6", "", decks)), 3, rng);
    expect(phase(mid)).toBe("turn");
    const saved = { ...mid.turns[0] };
    delete saved.ended;
    expect(phase({ ...mid, turns: [saved] })).toBe("upkeep");
    const host = document.createElement("div");
    render(turnTrackerView(game), host);
    expect(host.querySelector(".mm-turn-label")?.textContent).toBe("Final turn 3");
    render(turnTrackerView(newGame("g5", "", decks)), host);
    expect(host.querySelector("#mmTurnTracker")).toBeNull();
  });

  it("rolls the Boon's tier from the table's odds", () => {
    const game = summon(start(newGame("g1", "", decks)), 5, () => 0.99);
    // Ana has the strongest deck and no one has entered mana: the leader's odds, 70/25/5.
    expect(game.turns[0].reading.odds).toEqual({ lesser: 0.7, generous: 0.25, extravagant: 0.05 });
    expect(game.turns[0].tier).toBe("extravagant");
  });

  it("passing the turn takes the next player's mana and summons their Boon", () => {
    const rng = seeded(7);
    let game = start(newGame("g7", "", decks));
    expect(nextSeat(game)).toBe(0);
    game = summon(game, 5, rng);
    expect(nextSeat(game)).toBe(1);
    // Not before a turn has started.
    expect(passTurn(start(newGame("g8", "", decks)), 2, rng).turns).toHaveLength(0);
    game = passTurn(game, 2, rng);
    expect(game.turns[0].ended).toBe(true);
    expect(game.turns[1]).toMatchObject({ seat: 1, mana: 2, outcome: "resolved", ended: false });
    expect(phase(game)).toBe("turn");
    expect(nextSeat(game)).toBe(2);
    // Taking the Boon back leaves Ben at his upkeep.
    game = undo(game);
    expect(phase(game)).toBe("upkeep");
    expect(activeSeat(game)).toBe(1);
    // A player who has left is skipped.
    game = summon(game, 2, rng);
    game = toggleOut(game, 2);
    expect(nextSeat(game)).toBe(0);
    expect(passTurn(game, 6, rng).turns.at(-1)).toMatchObject({ seat: 0, round: 2, mana: 6 });
  });

  it("Eye of the Storm holds the turn until its d100 is entered", () => {
    const base = summon(start(newGame("g1", "", decks)), 0, seeded(5));
    const eye = {
      ...base,
      turns: [
        { ...base.turns[0], outcome: "stack" as const, boon: { id: "X50", awaitingRoll: true } },
      ],
    };
    expect(phase(eye)).toBe("stack");
    expect(passTurn(eye, 3, seeded(6))).toBe(eye);
    const rolled = enterEyeRoll(eye, 30, seeded(6));
    expect(rolled.turns[0].boon.extras).toHaveLength(2);
    expect(rolled.turns[0].outcome).toBe("resolved");
    expect(phase(rolled)).toBe("turn");
  });

  it("restores a saved game only for the same decks", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    } as unknown as Storage;
    const game = summon(start(newGame("g9", "", decks)), 3, seeded(2));
    saveGame(storage, game);
    expect(loadGame(storage, "g9", [...decks].reverse())?.turns).toHaveLength(1);
    expect(loadGame(storage, "g9", decks.slice(0, 2))).toBeNull();
    expect(loadGame(storage, "other", decks)).toBeNull();
  });
});

describe("screens", () => {
  it("shows the launch button to the host of a charted Gathering only", () => {
    const host = document.createElement("div");
    let isHost = false;
    const refresh = mountLaunch(host, {
      battle: () => ({ key: "g", title: "Night", isHost }),
      decks: () => [deck("Ana", 6), deck("Ben", 5)],
    });
    expect(host.querySelector("#maelstromLaunchBtn")).toBeNull();
    isHost = true;
    refresh();
    expect(host.querySelector("#maelstromLaunchBtn")?.textContent?.trim()).toBe(
      "Unleash the Storm",
    );
  });

  it("plays a turn: begin, enter mana, summon and resolve", () => {
    openMaelstrom({ key: "g2", title: "Night", isHost: true }, [deck("Ana", 7), deck("Ben", 4)], {
      rng: seeded(11),
      storage: null,
    });
    const click = (id: string) => document.querySelector<HTMLButtonElement>(`#${id}`)!.click();
    expect(document.querySelector(".mm-title")?.textContent).toBe("Mana Maelstrom");
    click("mmBeginBtn");
    expect(document.querySelector(".mm-player")?.textContent).toBe("Ana");
    expect(document.querySelector(".mm-surge-check")).toBeNull();
    click("mmSummonBtn");
    expect(document.querySelector(".mm-boon-name")?.textContent).toBeTruthy();
    expect(document.querySelector(".mm-boon-text")?.textContent).not.toContain("{d");
    expect(document.querySelector("#mmResolveBtn")).toBeNull();
    expect(document.querySelector("#mmCounterBtn")).toBeNull();
    expect(document.querySelector(".mm-kicker")?.textContent?.trim()).toMatch(/^Ana's turn/);
    expect(document.querySelector("#mmEndTurnBtn")?.textContent?.trim()).toBe(
      "End Ana's turn · Summon Ben's Boon",
    );
    expect(document.querySelector(".mm-pass .mm-label")?.textContent).toBe(
      "Ben's mana at the start of their upkeep",
    );
    expect(document.querySelector(".mm-boon-name")?.textContent).toBeTruthy();
    click("mmEndTurnBtn");
    // Ben's Boon is summoned straight away, with no upkeep screen in between.
    expect(document.querySelector(".mm-player")).toBeNull();
    expect(document.querySelector(".mm-kicker")?.textContent?.trim()).toBe("Ben's turn · 0 mana");
    expect(document.querySelector("#mmEndTurnBtn")?.textContent?.trim()).toBe(
      "End Ben's turn · Summon Ana's Boon",
    );
    click("mmUndoBtn");
    expect(document.querySelector(".mm-player")?.textContent).toBe("Ben");
    expect(document.querySelector(".mm-turn-label")?.textContent).toBe("Game turn 1");
    expect(document.querySelectorAll(".mm-pip-done")).toHaveLength(1);
    expect(document.querySelector(".mm-log summary")?.textContent).toBe("Storm log (1)");
    // Each log entry opens its Boon card in a popover.
    const entry = document.querySelector<HTMLButtonElement>(".mm-log-btn")!;
    const pop = document.getElementById(entry.getAttribute("popovertarget")!)!;
    expect(pop.hasAttribute("popover")).toBe(true);
    expect(pop.querySelector(".mm-boon-name")?.textContent).toBeTruthy();
  });

  it("gives each tier its own frame, and names the Archmage", () => {
    const decks = [deck("Ana", 4), deck("Ben", 7), deck("Cy", 5)];
    const card = (boon: { id: string; extras?: { id: string }[] }) => {
      const base = summon(start(newGame("g3", "", decks)), 0, seeded(8));
      const game = { ...base, turns: [{ ...base.turns[0], boon }] };
      const host = document.createElement("div");
      const noop = () => {};
      render(
        maelstromView(
          game,
          { mana: 0, confirmingEnd: false },
          {
            close: noop,
            move: noop,
            begin: noop,
            mana: noop,
            summon: noop,
            eyeRoll: noop,
            undo: noop,
            toggleOut: noop,
            passTurn: noop,
            end: noop,
          },
        ),
        host,
      );
      return host.querySelector<HTMLElement>(".mm-boon")!;
    };
    const shape = (el: HTMLElement) => ({
      gems: el.querySelectorAll(":scope > .mm-crest .mm-gem").length,
      corners: el.querySelectorAll(":scope > .mm-corners i").length,
      sparks: el.querySelectorAll(":scope > .mm-sparks i").length,
    });
    expect(shape(card({ id: "L18" }))).toEqual({ gems: 1, corners: 0, sparks: 0 });
    expect(shape(card({ id: "G21" }))).toEqual({ gems: 2, corners: 4, sparks: 0 });
    expect(shape(card({ id: "X17" }))).toEqual({ gems: 3, corners: 4, sparks: 8 });
    const bazaar = card({ id: "X49", extras: [{ id: "X17" }, { id: "G21" }] });
    expect(bazaar.classList.contains("mm-mythic")).toBe(true);
    expect(shape(bazaar.querySelector<HTMLElement>(".mm-nested.mm-tier-extravagant")!).sparks).toBe(
      0,
    );
    const drain = card({ id: "L39" });
    expect(drain.querySelector(".mm-boon-text")?.textContent).toContain("The Archmage loses");
    expect(drain.textContent).toContain("The Archmage: Ben (strongest deck)");
  });
});
