// Mana Maelstrom: catalogue shape, tier bands, dice, Boon draws and the turn cycle.
// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import { BOONS, boonById } from "../../data/maelstrom-boons";
import { closeTryADeckModal } from "../../ui/tad-modal";
import { diceIn, roll, rollDice, textParts, type Rng } from "./dice";
import { boonWeight, drawBoon } from "./draw";
import { mountLaunch } from "./index";
import { openMaelstrom } from "./maelstrom-screen";
import {
  activeSeat,
  currentRound,
  loadGame,
  newGame,
  phase,
  saveGame,
  settle,
  start,
  summon,
  toggleOut,
  undo,
  type MaelstromDeck,
} from "./state";
import { deckPoints, manaPoints, readTier, surgeTier, tierFromPoints } from "./tiers";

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

  it("raises the tier one step on a natural 20, never past Extravagant", () => {
    expect(surgeTier("lesser", 19)).toBe("lesser");
    expect(surgeTier("lesser", 20)).toBe("generous");
    expect(surgeTier("extravagant", 20)).toBe("extravagant");
  });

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
  it("rolls within range and rolls each distinct die once", () => {
    const rng = seeded(1);
    for (let i = 0; i < 500; i++) {
      const value = roll(6, rng);
      expect(value).toBeGreaterThanOrEqual(1);
      expect(value).toBeLessThanOrEqual(6);
    }
    expect(roll(20, () => 0.999999)).toBe(20);
    const rolls = rollDice("-{d3}/-{d3} and {d6}", fixed(0, 0.99));
    expect(rolls).toEqual({ d3: 1, d6: 6 });
    expect(textParts("A creature gets -{d3}/-{d3}.", rolls)).toEqual([
      "A creature gets -",
      { die: "d3", value: 1 },
      "/-",
      { die: "d3", value: 1 },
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

  it("Grand Bazaar adds two Generous Boons; Eye of the Storm follows its d100", () => {
    const pickLast = 0.999999;
    // Last Extravagant Boon is X50 (Eye); a high d100 gives two more Extravagant Boons, both kept.
    const eye = drawBoon("extravagant", [], new Set(), fixed(pickLast));
    expect(eye.id).toBe("X50");
    expect(eye.rolls.d100).toBe(100);
    expect(eye.extras?.map((e) => boonById(e.id)?.tier)).toEqual(["extravagant", "extravagant"]);
    expect(eye.extras?.some((e) => boonById(e.id)?.special)).toBe(false);
    expect(eye.chooseOne).toBeUndefined();
    const bazaar = drawBoon("extravagant", [], new Set(["X50"]), fixed(pickLast));
    expect(bazaar.id).toBe("X49");
    expect(bazaar.extras?.map((e) => boonById(e.id)?.tier)).toEqual(["generous", "generous"]);
  });
});

describe("game", () => {
  const decks = [deck("Ana", 7), deck("Ben", 4.5), deck("Cy", 5.5)];

  it("cycles upkeeps, puts each Boon on the stack and counts rounds", () => {
    let game = start(newGame("g1", "Friday", decks));
    const rng = seeded(3);
    expect(phase(game)).toBe("upkeep");
    expect(activeSeat(game)).toBe(0);
    game = summon(game, 5, rng);
    expect(phase(game)).toBe("stack");
    game = settle(game, "resolved");
    expect(activeSeat(game)).toBe(1);
    game = summon(game, 1, rng);
    // Ben trails Ana by 2.5 Spark and 4 mana: an Extravagant Boon.
    expect(game.turns[1].reading.tier).toBe("extravagant");
    expect(game.turns[1].reading.sparkLeader).toBe(0);
    game = undo(game);
    expect(game.turns).toHaveLength(1);
    game = settle(summon(game, 1, rng), "resolved");
    game = toggleOut(game, 2);
    expect(activeSeat(game)).toBe(0);
    expect(currentRound(game)).toBe(2);
  });

  it("can't counter a mythic Boon", () => {
    const game = summon(start(newGame("g1", "", decks)), 0, seeded(5));
    const as = (id: string) => ({
      ...game,
      turns: [{ ...game.turns[0], boon: { id, rolls: {} } }],
    });
    expect(settle(as("X43"), "countered").turns[0].outcome).toBe("stack");
    expect(settle(as("X1"), "countered").turns[0].outcome).toBe("countered");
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
    click("mmSummonBtn");
    expect(document.querySelector(".mm-boon-name")?.textContent).toBeTruthy();
    expect(document.querySelector(".mm-boon-text")?.textContent).not.toContain("{d");
    click("mmResolveBtn");
    expect(document.querySelector(".mm-player")?.textContent).toBe("Ben");
    expect(document.querySelector(".mm-log summary")?.textContent).toBe("Storm log (1)");
  });
});
