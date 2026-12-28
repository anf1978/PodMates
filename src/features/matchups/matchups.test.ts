// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CardRecord } from "../../cards/tuple";
import { buildMatchDeck, type MatchupResult, type SideSummary } from "../../engine";
import { closeAllModals } from "../../ui/modal";
import { mount, type MatchupPorts } from "./index";
import {
  addRecent,
  filterDecks,
  gauntletOrder,
  nextGauntlet,
  groupCounts,
  initialState,
  methodShares,
  sortGauntlet,
  toDeckOption,
  unresolvedNote,
  verdict,
  winBar,
  withDecks,
  type DeckOption,
  type MatchupEntry,
} from "./state";

const option = (
  id: string,
  group: DeckOption["group"],
  label = id,
  extra: Partial<DeckOption> = {},
): DeckOption => ({
  id,
  label,
  list: id,
  commander: label,
  group,
  colors: "G",
  meta: "",
  ...extra,
});

const side = (name: string, winRate: number, over: Partial<SideSummary> = {}): SideSummary => ({
  name,
  winRate,
  winRateFirst: winRate,
  winRateSecond: winRate,
  medianWinRound: 9,
  methods: { combat: 0.7, combo: 0.3, burn: 0.01, mill: 0, points: 0 },
  removal: 1,
  wipes: 0.2,
  counters: 0,
  comboAttempts: 0,
  boardRound6: 5,
  medianCommanderTurn: 4,
  mulligans: 0.4,
  ...over,
});
const result = (a: number, b: number, unresolved = 0): MatchupResult => ({
  games: 400,
  unresolved,
  sides: [side("Mine", a), side("Theirs", b)],
});
const entry = (opp: string, rate: number): MatchupEntry => ({
  mine: option("m", "mine"),
  opponent: option(opp, "precon"),
  result: result(rate, 1 - rate),
});

describe("Matchup Lab state", () => {
  it("reads decks with missing or odd fields instead of failing", () => {
    const colors = (c: string) =>
      c === "Boom"
        ? (() => {
            throw new Error("x");
          })()
        : "G";
    expect(
      toDeckOption({ id: "a", group: "mine", list: "1 Forest", commander: undefined }, colors),
    ).toEqual({
      id: "a",
      group: "mine",
      list: "1 Forest",
      commander: "",
      label: "Untitled deck",
      colors: "",
      meta: "",
    });
    expect(
      toDeckOption({ id: "b", group: "podmate", list: "", commander: "Lathril" }, colors),
    ).toBeNull();
    expect(
      toDeckOption({ id: "c", group: "mine", list: 42, commander: "Lathril" }, colors),
    ).toBeNull();
    expect(
      toDeckOption({ id: "d", group: "mine", list: "x", commander: " Lathril ", label: 7 }, colors),
    ).toMatchObject({
      label: "Lathril",
      commander: "Lathril",
      colors: "G",
    });
    expect(
      toDeckOption({ id: "e", group: "mine", list: "x", commander: "Boom" }, colors)?.colors,
    ).toBe("");
  });

  it("sorts decks, preselects your first deck and leaves the opponent to choose", () => {
    const s = withDecks(
      initialState(),
      [option("m2", "mine", "Zur"), option("m1", "mine", "Atraxa")],
      [option("p1", "precon", "B"), option("x", "podmate", "Z"), option("p2", "precon", "A")],
    );
    expect(s.phase).toBe("ready");
    expect(s.mine.map((d) => d.id)).toEqual(["m1", "m2"]);
    expect(s.opponents.map((d) => d.id)).toEqual(["x", "p2", "p1"]);
    expect(s.mineId).toBe("m1");
    expect(s.opponentId).toBeNull();
    const again = withDecks({ ...s, opponentId: "p2" }, s.mine, s.opponents);
    expect(again.opponentId).toBe("p2");
    expect(withDecks(initialState(), [], []).message).toContain("Save a deck");
  });

  it("filters the picker by search words, source, colours and suggestions", () => {
    const decks = [
      option("a", "precon", "Elf Army", { colors: "G", meta: "Lathril · Tribal" }),
      option("b", "precon", "Dragons", { colors: "BRG", meta: "The Ur-Dragon · Tribal" }),
      option("c", "podmate", "Ann's Atraxa", { colors: "WUBG" }),
    ];
    const f = (over: object) =>
      filterDecks(decks, { query: "", group: "all", colors: "", ...over }, ["b", "a"]);
    expect(f({ query: "tribal dragon" }).map((d) => d.id)).toEqual(["b"]);
    expect(f({ group: "podmate" }).map((d) => d.id)).toEqual(["c"]);
    expect(f({ colors: "BG" }).map((d) => d.id)).toEqual(["b", "c"]);
    expect(f({ group: "suggested" }).map((d) => d.id)).toEqual(["b", "a"]);
    expect(groupCounts(decks)).toEqual({ precon: 2, podmate: 1 });
  });

  it("gives a verdict, a win bar that adds to 100 and the methods that matter", () => {
    expect(verdict(result(0.62, 0.36))).toMatchObject({ tone: "favoured", badge: "Favoured" });
    expect(verdict(result(0.8, 0.18)).badge).toBe("Strong favourite");
    expect(verdict(result(0.3, 0.68))).toMatchObject({ tone: "underdog", badge: "Big underdog" });
    expect(verdict(result(0.49, 0.47)).tone).toBe("even");
    expect(winBar(result(0.5, 0.4))).toEqual([50, 10, 40]);
    expect(methodShares(side("x", 0.5)).map((m) => m.label)).toEqual(["Combat", "Combo"]);
    expect(unresolvedNote(result(0.5, 0.49, 0.01))).toBeNull();
    expect(unresolvedNote(result(0.4, 0.4, 0.2))).toContain("20% of games");
  });

  it("keeps recent runs newest first without repeats, and ranks a gauntlet toughest first", () => {
    let recent: MatchupEntry[] = [];
    recent = addRecent(recent, entry("a", 0.5));
    recent = addRecent(recent, entry("b", 0.6));
    recent = addRecent(recent, entry("a", 0.7));
    expect(recent.map((e) => [e.opponent.id, e.result.sides[0].winRate])).toEqual([
      ["a", 0.7],
      ["b", 0.6],
    ]);
    expect(sortGauntlet([entry("x", 0.8), entry("y", 0.2)]).map((e) => e.opponent.id)).toEqual([
      "y",
      "x",
    ]);
  });

  it("orders gauntlet opponents: suggestions, podmates, colour-sharing precons, curated", () => {
    const mine = option("m", "mine", "Mine", { colors: "G", list: "mine" });
    const order = gauntletOrder(
      mine,
      [
        option("c", "curated", "Curated"),
        option("p1", "precon", "Blue", { colors: "U" }),
        option("p2", "precon", "Green", { colors: "G" }),
        option("x", "podmate", "Pal"),
        option("s", "precon", "Suggested"),
        option("same", "precon", "Copy", { list: "mine" }),
      ],
      ["s"],
    );
    expect(order.map((d) => d.id)).toEqual(["s", "x", "p2", "p1", "c"]);
  });

  it("brings six new opponents each press, then starts a new cycle without the last six", () => {
    const mine = option("m", "mine", "Mine", { list: "mine" });
    const field = Array.from({ length: 15 }, (_, i) =>
      option(`p${String(i).padStart(2, "0")}`, "precon"),
    );
    const ids = (r: { field: DeckOption[] }) => r.field.map((d) => d.id);
    const r1 = nextGauntlet(mine, field, [], null);
    const r2 = nextGauntlet(mine, field, [], r1.history);
    const r3 = nextGauntlet(mine, field, [], r2.history);
    expect(ids(r1)).toEqual(["p00", "p01", "p02", "p03", "p04", "p05"]);
    expect(ids(r2)).toEqual(["p06", "p07", "p08", "p09", "p10", "p11"]);
    // Three fresh, then three from earlier rounds (never the six just played).
    expect(ids(r3)).toEqual(["p12", "p13", "p14", "p00", "p01", "p02"]);
    expect(r3.history.round).toBe(3);
    const r4 = nextGauntlet(mine, field, [], r3.history);
    expect(ids(r4).some((id) => r3.history.last.includes(id))).toBe(false);
    expect(ids(r4)).toHaveLength(6);
    // Another deck starts its own cycle.
    const other = option("o", "mine", "Other", { list: "other" });
    expect(ids(nextGauntlet(other, field, [], r4.history))).toEqual(ids(r1));
  });
});

describe("Matchup Lab panel", () => {
  const forest = {
    n: "Forest",
    t: "Basic Land — Forest",
    c: "",
    m: 0,
    o: "",
    ci: "G",
    p: "",
    r: "common",
    pm: "G",
    rt: false,
    g: false,
    b: false,
  } as CardRecord;
  const bear = {
    ...forest,
    n: "Bear",
    t: "Creature — Bear",
    c: "{1}{G}",
    m: 2,
    pm: "",
    pw: "2",
    tg: "2",
  };
  const deck = (name: string) =>
    buildMatchDeck(
      name,
      [
        { qty: 38, card: forest },
        { qty: 62, card: bear },
      ],
      [],
      "G",
      [],
    );

  afterEach(() => {
    closeAllModals();
    vi.useRealTimers();
  });

  function setup(over: Partial<MatchupPorts> = {}) {
    document.body.innerHTML = `<div id="matchupsPanel"><details><summary>Matchup Lab</summary><div id="matchupsArea"></div></details></div>`;
    const ports: MatchupPorts = {
      ready: () => true,
      signedIn: () => true,
      myDecks: vi.fn(async () => [option("m1", "mine", "My Bears")]),
      opponents: vi.fn(async () => [
        option("p1", "precon", "Their Bears"),
        option("p2", "precon", "Other Bears"),
      ]),
      savedAs: vi.fn(() => null),
      build: vi.fn((o: DeckOption) => deck(o.label)),
      describe: vi.fn(() => ({ spark: 4.5, bracket: "Bracket 2" })),
      suggest: vi.fn(async () => ["p2"]),
      ...over,
    };
    const feature = mount(document.getElementById("matchupsPanel")!, ports);
    return { ports, feature, area: document.getElementById("matchupsArea")! };
  }

  /** Lets the run's paint-between-steps timeouts finish. */
  async function finish() {
    for (let i = 0; i < 400; i++) await vi.advanceTimersByTimeAsync(5);
  }

  it("asks signed-out visitors to sign in and loads nothing", async () => {
    const { ports, feature, area } = setup({ signedIn: () => false });
    await feature.refresh();
    expect(area.textContent).toContain("Sign in");
    expect(ports.myDecks).not.toHaveBeenCalled();
    feature.destroy();
  });

  it("picks an opponent from the dialog, runs with progress and shows the verdict", async () => {
    vi.useFakeTimers();
    const { ports, feature, area } = setup();
    await feature.refresh();
    expect(area.querySelector(".mu-tile.is-mine")?.textContent).toContain("My Bears");
    expect(area.querySelector<HTMLButtonElement>("#muRunBtn")?.disabled).toBe(true);
    area.querySelector<HTMLButtonElement>(".mu-tile.is-empty")!.click();
    const dialog = document.querySelector(".mu-picker")!;
    expect(dialog.querySelector(".mu-chip.is-on")?.textContent).toContain("Suggested");
    dialog.querySelector<HTMLButtonElement>('[data-deck="p2"]')!.click();
    expect(document.querySelector(".mu-picker")).toBeNull();
    expect(area.querySelector(".mu-tile.is-theirs")?.textContent).toContain("Other Bears");
    area.querySelector<HTMLButtonElement>("#muRunBtn")!.click();
    await vi.advanceTimersByTimeAsync(1);
    expect(area.querySelector(".mu-progress")).not.toBeNull();
    await finish();
    expect(ports.build).toHaveBeenCalledTimes(2);
    expect(area.querySelector(".mu-badge")?.textContent).toBeTruthy();
    expect(area.querySelectorAll(".mu-card").length).toBe(2);
    expect(area.querySelector(".mu-tile-facts")?.textContent).toContain("Spark 4.5");
    feature.destroy();
  });

  it("clears either deck, starts over, and keeps a cleared choice cleared on reload", async () => {
    vi.useFakeTimers();
    const { feature, area } = setup();
    await feature.refresh();
    area.querySelector<HTMLButtonElement>(".mu-tile.is-empty")!.click();
    document.querySelector<HTMLButtonElement>('.mu-picker [data-deck="p2"]')!.click();
    expect(area.querySelector(".mu-tile.is-theirs .mu-tile-name")?.textContent).toBe("Other Bears");
    area.querySelector<HTMLButtonElement>(".mu-tile.is-theirs .mu-clear")!.click();
    expect(area.querySelector(".mu-tile.is-theirs")?.classList.contains("is-empty")).toBe(true);
    area.querySelector<HTMLButtonElement>(".mu-tile.is-mine .mu-clear")!.click();
    expect(area.querySelector(".mu-tile.is-mine")?.classList.contains("is-empty")).toBe(true);
    expect(area.querySelector<HTMLButtonElement>("#muGauntletBtn")?.disabled).toBe(true);
    await feature.refresh();
    expect(area.querySelector(".mu-tile.is-mine")?.classList.contains("is-empty")).toBe(true);

    area.querySelector<HTMLButtonElement>(".mu-tile.is-mine")!.click();
    document.querySelector<HTMLButtonElement>('.mu-picker [data-deck="m1"]')!.click();
    area.querySelector<HTMLButtonElement>(".mu-tile.is-empty")!.click();
    document.querySelector<HTMLButtonElement>('.mu-picker [data-deck="p1"]')!.click();
    area.querySelector<HTMLButtonElement>("#muRunBtn")!.click();
    await finish();
    expect(area.querySelector(".mu-result")).not.toBeNull();
    area.querySelector<HTMLButtonElement>("#muStartOverBtn")!.click();
    expect(area.querySelector(".mu-result")).toBeNull();
    expect(area.querySelectorAll(".mu-tile.is-empty").length).toBe(2);
    expect(area.querySelector("#muStartOverBtn")).toBeNull();
    feature.destroy();
  });

  it("chooses the deck sent from Deck Chart, saved or not, over the first saved deck", async () => {
    const saved = [option("m1", "mine", "Aardvarks"), option("m2", "mine", "Zebras")];
    const chosen = (area: HTMLElement) =>
      area.querySelector(".mu-tile.is-mine .mu-tile-name")?.textContent;
    const { feature, area } = setup({
      myDecks: async () => saved,
      savedAs: (deck, mine) => mine.find((d) => d.label === deck.label) ?? null,
    });
    const details = document.querySelector("details")!;
    feature.test(option("chart:1", "mine", "Zebras"));
    expect(details.open).toBe(true);
    await vi.waitFor(() => expect(chosen(area)).toBe("Zebras"));
    // The panel is open already and the next deck isn't saved.
    feature.test(option("chart:2", "mine", "Newts"));
    await vi.waitFor(() => expect(chosen(area)).toBe("Newts"));
    await feature.refresh();
    expect(chosen(area)).toBe("Newts");
    // Cleared, it stays cleared, but can still be picked.
    area.querySelector<HTMLButtonElement>(".mu-tile.is-mine .mu-clear")!.click();
    await feature.refresh();
    expect(chosen(area)).toBeUndefined();
    // Saved since: one deck, not two.
    feature.test(option("chart:3", "mine", "Newts"));
    await vi.waitFor(() => expect(chosen(area)).toBe("Newts"));
    saved.push(option("m3", "mine", "Newts"));
    await feature.refresh();
    expect(chosen(area)).toBe("Newts");
    area.querySelector<HTMLButtonElement>(".mu-tile.is-mine .mu-change")!.click();
    expect(document.querySelectorAll('.mu-picker [data-deck^="chart"]')).toHaveLength(0);
    expect(document.querySelectorAll(".mu-picker [data-deck]")).toHaveLength(3);
    feature.destroy();
  });

  it("offers the sent deck to a player with no saved decks", async () => {
    const { feature, area } = setup({ myDecks: async () => [] });
    feature.test(option("chart:1", "mine", "Newts"));
    await vi.waitFor(() => expect(area.textContent).toContain("Newts"));
    expect(area.textContent).not.toContain("Save a deck");
    feature.destroy();
  });

  it("runs a gauntlet and lists it toughest first", async () => {
    vi.useFakeTimers();
    const { feature, area } = setup();
    await feature.refresh();
    area.querySelector<HTMLButtonElement>("#muGauntletBtn")!.click();
    await finish();
    expect(area.querySelector(".mu-gauntlet .mu-section-title")?.textContent).toMatch(
      /Gauntlet 1: .* of 2/,
    );
    expect(area.querySelectorAll(".mu-gauntlet .mu-run-row").length).toBe(2);
    expect(area.querySelector("#muGauntletBtn")?.textContent).toContain("next 6");
    area.querySelector<HTMLButtonElement>(".mu-gauntlet .mu-run-row")!.click();
    expect(area.querySelector(".mu-result")).not.toBeNull();
    // A second press still runs (only two opponents exist, so they come round again).
    area.querySelector<HTMLButtonElement>("#muGauntletBtn")!.click();
    await finish();
    expect(area.querySelector(".mu-gauntlet .mu-section-title")?.textContent).toMatch(
      /Gauntlet 2:/,
    );
    feature.destroy();
  });

  it("keeps working when one source fails, and offers a retry when your decks fail", async () => {
    const opp = setup({ opponents: vi.fn(async () => Promise.reject(new Error("offline"))) });
    await opp.feature.refresh();
    expect(opp.area.querySelector(".mu-tile.is-mine")?.textContent).toContain("My Bears");
    expect(opp.area.textContent).toContain("Couldn't load the opponents");
    opp.feature.destroy();

    const myDecks = vi.fn(async (): Promise<DeckOption[]> => Promise.reject(new Error("offline")));
    const mine = setup({ myDecks });
    await mine.feature.refresh();
    expect(mine.area.textContent).toContain("Couldn't load your saved decks");
    myDecks.mockResolvedValueOnce([option("m1", "mine", "My Bears")]);
    mine.area.querySelector<HTMLButtonElement>("#muRetryBtn")!.click();
    await vi.waitFor(() => expect(mine.area.querySelector(".mu-tile.is-mine")).not.toBeNull());
    mine.feature.destroy();
  });

  it("waits for the card database instead of stopping on an error", async () => {
    vi.useFakeTimers();
    let ready = false;
    const { ports, feature, area } = setup({ ready: () => ready });
    (document.querySelector("details") as HTMLDetailsElement).open = true;
    await feature.refresh();
    expect(area.textContent).toContain("Gathering decks");
    expect(ports.myDecks).not.toHaveBeenCalled();
    ready = true;
    await vi.advanceTimersByTimeAsync(1100);
    expect(ports.myDecks).toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(10);
    expect(area.querySelector(".mu-tile.is-mine")).not.toBeNull();
    feature.destroy();
  });

  it("explains when a deck is too small to play", async () => {
    vi.useFakeTimers();
    const { feature, area } = setup({
      build: () => buildMatchDeck("Tiny", [{ qty: 20, card: forest }], [], "G", []),
    });
    await feature.refresh();
    area.querySelector<HTMLButtonElement>(".mu-tile.is-empty")!.click();
    document.querySelector<HTMLButtonElement>('.mu-picker [data-deck="p2"]')!.click();
    area.querySelector<HTMLButtonElement>("#muRunBtn")!.click();
    await finish();
    expect(area.textContent).toContain("fewer than 40 cards");
    feature.destroy();
  });
});
