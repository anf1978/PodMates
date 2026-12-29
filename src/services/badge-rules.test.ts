import { describe, expect, it } from "vitest";
import {
  badgeProgress,
  isReached,
  readBattle,
  type BattleFact,
  type DeckFact,
} from "./badge-rules";
import type { BadgeId } from "../ui/badge-model";

const DAY = 86_400_000;
const START = new Date(2026, 0, 5, 12).getTime();
const battle = (n: number, extra: Partial<BattleFact> = {}): BattleFact => ({
  at: START + n * DAY,
  others: [{ player: "ben", spark: 6 }],
  commander: "Krenko",
  spark: 6,
  result: null,
  rated: false,
  moment: false,
  ...extra,
});
const many = (count: number, extra?: (i: number) => Partial<BattleFact>) =>
  Array.from({ length: count }, (_, i) => battle(i, extra?.(i)));
const earned = (battles: BattleFact[], id: BadgeId) => isReached(id, badgeProgress({ battles }));
const won = { result: "won" } as const;
const lost = { result: "lost" } as const;

describe("reading a Chronicles entry", () => {
  const entry = {
    createdAt: 5,
    winnerDeck: 1,
    decks: [
      { uid: "ben", player: "Ben", commander: "Atraxa", spark: 7 },
      { uid: "me", player: "Ann", commander: "Krenko", spark: 5 },
      { player: "Guest" },
    ],
    feedbackResponses: [
      { uid: "me", displayName: "Ann", fun: 4, accuracy: 3, bestMoment: " Wow ", submittedAt: 6 },
    ],
  };
  it("sees it from the player's side", () => {
    expect(readBattle(entry, "me", "Ann")).toEqual({
      at: 5,
      others: [
        { player: "ben", spark: 7 },
        { player: "name:Guest", spark: null },
      ],
      commander: "Krenko",
      spark: 5,
      result: "won",
      rated: true,
      moment: true,
    });
    expect(readBattle({ ...entry, winnerDeck: -1 }, "me", "")?.result).toBe("draw");
    expect(readBattle({ ...entry, winnerDeck: undefined }, "me", "")?.result).toBeNull();
  });
  it("matches old entries by name, and skips battles without me or without anybody else", () => {
    const old = { ...entry, decks: [{ player: "Ann" }, { player: "Ben" }] };
    expect(readBattle(old, "me", "Ann")?.result).toBe("lost");
    expect(readBattle(old, "me", "")).toBeNull();
    expect(readBattle({ ...entry, decks: [{ uid: "me" }, { uid: "me" }] }, "me", "")).toBeNull();
    expect(readBattle({ ...entry, decks: [null, 3] as unknown[] }, "me", "Ann")).toBeNull();
  });
});

describe("battle badges", () => {
  it("dates a counting badge by the battle that reached it", () => {
    const progress = badgeProgress({ battles: many(12).reverse() });
    expect(progress.regular).toEqual({ have: 12, at: START + 9 * DAY });
    expect(progress.veteran).toEqual({ have: 12, at: 0 });
  });
  it("counts six at the table, three in a day and twelve different months", () => {
    const five = Array.from({ length: 5 }, () => ({ player: null, spark: null }));
    expect(earned([battle(0, { others: five })], "full-house")).toBe(true);
    expect(earned([battle(0, { others: five.slice(1) })], "full-house")).toBe(false);
    expect(earned([battle(0), battle(0.1), battle(0.2)], "one-more")).toBe(true);
    expect(earned(many(3), "one-more")).toBe(false);
    expect(
      earned(
        many(12, (i) => ({ at: START + i * 31 * DAY })),
        "year-rounder",
      ),
    ).toBe(true);
    expect(earned(many(40), "year-rounder")).toBe(false);
  });
  it("needs wins in a row, ignoring battles nobody recorded a result for", () => {
    const [a, b, c, d] = many(4);
    expect(earned([{ ...a!, ...won }, b!, { ...c!, ...won }, { ...d!, ...won }], "hat-trick")).toBe(
      true,
    );
    expect(
      earned(
        [
          { ...a!, ...won },
          { ...b!, ...lost },
          { ...c!, ...won },
          { ...d!, ...won },
        ],
        "hat-trick",
      ),
    ).toBe(false);
    expect(
      earned(
        many(10, () => lost),
        "still-standing",
      ),
    ).toBe(true);
    expect(earned(many(10), "still-standing")).toBe(false);
  });
  it("compares Sparks only when they are known", () => {
    const at = (spark: number | null, others: (number | null)[], result = won) =>
      earned.bind(null, [
        battle(0, { ...result, spark, others: others.map((s) => ({ player: "x", spark: s })) }),
      ]);
    expect(at(4, [5, 6])("underdog")).toBe(true);
    expect(at(4, [4, 6])("underdog")).toBe(false);
    expect(at(4, [5, null])("underdog")).toBe(false);
    expect(at(null, [5])("underdog")).toBe(false);
    expect(at(4, [6, null])("giant-slayer")).toBe(true);
    expect(at(4.1, [6])("giant-slayer")).toBe(false);
  });
  it("wants five wins against one player, and five different commanders", () => {
    const against = (name: (i: number) => string) =>
      many(5, (i) => ({ ...won, others: [{ player: name(i), spark: null }], commander: name(i) }));
    expect(
      earned(
        against(() => "ben"),
        "nemesis",
      ),
    ).toBe(true);
    expect(
      earned(
        against((i) => `p${i}`),
        "nemesis",
      ),
    ).toBe(false);
    expect(
      earned(
        against((i) => `p${i}`),
        "quick-change",
      ),
    ).toBe(true);
    expect(
      earned(
        many(1, () => ({ result: "draw" })),
        "honours-even",
      ),
    ).toBe(true);
  });
});

describe("deck, crafting and pod badges", () => {
  const deck = (extra: Partial<DeckFact> = {}): DeckFact => ({
    spark: 5,
    speed: 5,
    consistency: 5,
    versatility: 5,
    venom: 5,
    bracket: "3",
    combo: false,
    colors: "R",
    cards: ["Sol Ring", "Goblin King"],
    lands: 36,
    ...extra,
  });
  it("reads them from the decks together", () => {
    const decks = [
      deck({ colors: "WU", bracket: "1-2" }),
      deck({ colors: "BG", bracket: "4", venom: 9 }),
      deck({ bracket: "5", lands: 42, combo: true }),
      deck({ speed: 8.9 }),
      deck(),
    ];
    const progress = badgeProgress({ decks, deckCount: 10 });
    const got = (Object.keys(progress) as BadgeId[]).filter((id) => isReached(id, progress));
    expect(got.sort()).toEqual(
      ["first-brew", "collector", "full-spectrum", "bracket-hopper", "combo-player"]
        .concat("toxic", "pet-card", "landlord")
        .sort(),
    );
    expect(
      badgeProgress({ decks: decks.map((d) => ({ ...d, cards: ["Sol Ring"] })) }),
    ).toMatchObject({
      "pet-card": { have: 0 },
    });
  });
  it("leaves out what could not be read, and takes the first pod's date", () => {
    expect(badgeProgress({})).toEqual({});
    const progress = badgeProgress({
      joined: [30, 20],
      hosted: [9],
      avatar: true,
      craft: { changes: 10, primers: 0, notes: 25 },
    });
    expect(progress["one-of-us"]).toEqual({ have: 2, at: 20 });
    expect(progress.emcee).toEqual({ have: 1, at: 9 });
    const got = (Object.keys(progress) as BadgeId[]).filter((id) => isReached(id, progress));
    expect(got.sort()).toEqual(["annotator", "emcee", "one-of-us", "portrait", "tinkerer"]);
  });
});
