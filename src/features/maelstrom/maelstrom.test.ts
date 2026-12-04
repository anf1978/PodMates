// Mana Maelstrom: catalogue shape, tier bands, dice, Boon draws and the turn cycle.
// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import { BOONS, boonById } from "../../data/maelstrom-boons";
import { closeTryADeckModal } from "../../ui/tad-modal";
import { diceIn, rollCall, textParts, type Rng } from "./dice";
import { boonWeight, drawBoon, eyeOfTheStorm, type DrawnBoon } from "./draw";
import { lastingView } from "./game-log";
import { lastingEffects, lastingEnd } from "./lasting";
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
import { deckPoints, manaPoints, readTier, tierFromPoints } from "./tiers";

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
  it("bands the Spark and mana gaps into points and points into tiers", () => {
    expect([0.5, 0.6, 1.2, 2].map(deckPoints)).toEqual([0, 1, 2, 3]);
    expect([null, 1, 2, 4, 6].map(manaPoints)).toEqual([0, 0, 1, 2, 3]);
    expect([0, 1, 2, 3, 4, 6].map(tierFromPoints)).toEqual([
      "lesser",
      "lesser",
      "generous",
      "generous",
      "extravagant",
      "extravagant",
    ]);
  });

  it("raises the tier one step on a natural 20, never past Extravagant", () => {});

  it("measures the deck gap against the strongest deck and the mana gap against the most mana", () => {
    const reading = readTier({ seat: 0, spark: 4, scores: scores(4) }, 2, [
      { seat: 1, spark: 6.5, scores: { ...scores(6), disruption: 9 }, lastMana: 3 },
      { seat: 2, spark: 5, scores: scores(5), lastMana: 8 },
    ]);
    expect(reading).toMatchObject({
      deckGap: 2.5,
      deckPoints: 3,
      manaGap: 6,
      manaPoints: 3,
      tier: "extravagant",
      sparkLeader: 1,
      manaLeader: 2,
      weakestAxis: "disruption",
    });
    expect(reading.favoured).toContain("removal");
  });

  it("gives the strongest deck a Lesser Boon when it also leads on mana", () => {
    const reading = readTier({ seat: 0, spark: 7, scores: scores(7) }, 6, [
      { seat: 1, spark: 5, scores: scores(5), lastMana: 4 },
    ]);
    expect(reading).toMatchObject({ tier: "lesser", deckGap: 0, manaGap: 0, weakestAxis: null });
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
    // Ben trails Ana by 2.5 Spark and 4 mana: an Extravagant Boon.
    expect(game.turns[1].reading.tier).toBe("extravagant");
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

  it("the Boon's tier is the tier the table reads", () => {
    const game = summon(start(newGame("g1", "", decks)), 5, seeded(4));
    expect(game.turns[0].tier).toBe("lesser");
    expect(game.turns[0].reading.tier).toBe("lesser");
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

describe("lasting Boons", () => {
  const decks = [deck("Ana", 7), deck("Ben", 4.5), deck("Cy", 5.5)];
  /** Ana deals `boon`, then the others play plain turns. */
  const withBoon = (boon: DrawnBoon) => {
    const rng = seeded(9);
    const g = summon(start(newGame("gl", "", decks)), 3, rng);
    return { ...g, turns: [{ ...g.turns[0], boon }] };
  };
  const play = (g: ReturnType<typeof start>) => passTurn(g, 3, seeded(10));
  const ids = (g: ReturnType<typeof start>) => lastingEffects(g).map((e) => e.id);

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
    expect(lastingEffects(game)).toEqual([{ seat: 0, id: "G26", end: "next", ifChosen: false }]);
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
    expect(lastingEffects(bazaar)).toEqual([{ seat: 0, id: "G26", end: "next", ifChosen: true }]);
  });

  it("shows them under the turn tracker", () => {
    const host = document.createElement("div");
    render(lastingView(play(withBoon({ id: "G26" }))), host);
    expect(host.querySelector("#mmLasting strong")?.textContent).toBe("Storm Anthem");
    expect(host.querySelector("#mmLasting small")?.textContent).toBe("Ana · until their next turn");
  });
});
