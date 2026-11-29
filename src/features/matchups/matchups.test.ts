// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import type { CardRecord } from "../../cards/tuple";
import { buildMatchDeck, type MatchupResult, type SideSummary } from "../../engine";
import { mount, type MatchupPorts } from "./index";
import { detailRows, headline, howItWins, initialState, unresolvedNote, withDecks } from "./state";
import type { DeckOption } from "./state";

const option = (id: string, group: DeckOption["group"], label = id): DeckOption => ({
  id,
  label,
  list: "",
  commander: "",
  group,
});

const side = (name: string, winRate: number, over: Partial<SideSummary> = {}): SideSummary => ({
  name,
  winRate,
  winRateFirst: winRate,
  winRateSecond: winRate,
  medianWinRound: 9,
  methods: { combat: 0.7, combo: 0.3, burn: 0, points: 0 },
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

describe("Matchup Lab state", () => {
  it("sorts the pickers (podmates first) and keeps a still-valid choice", () => {
    const s = withDecks(
      { ...initialState(), opponentId: "p2" },
      [option("m2", "mine", "Zur"), option("m1", "mine", "Atraxa")],
      [option("p1", "precon", "B"), option("x", "podmate", "Z"), option("p2", "precon", "A")],
    );
    expect(s.phase).toBe("ready");
    expect(s.mine.map((d) => d.id)).toEqual(["m1", "m2"]);
    expect(s.opponents.map((d) => d.id)).toEqual(["x", "p2", "p1"]);
    expect(s.mineId).toBe("m1");
    expect(s.opponentId).toBe("p2");
  });

  it("asks for a saved deck when there are none", () => {
    const s = withDecks(initialState(), [], [option("p1", "precon")]);
    expect(s.phase).toBe("error");
    expect(s.message).toContain("Save a deck");
  });

  it("words the result plainly, calling near-even matchups too close", () => {
    expect(headline(result(0.62, 0.36))).toBe(
      "Your deck is favoured: your deck won 62% and Theirs 36% of 400 simulated games.",
    );
    expect(headline(result(0.3, 0.68))).toContain("Theirs is favoured");
    expect(headline(result(0.49, 0.47))).toContain("Too close to call");
    expect(howItWins(side("x", 0.5))).toBe("70% in combat, 30% by combo");
    expect(howItWins(side("x", 0, { methods: { combat: 0, combo: 0, burn: 0, points: 0 } }))).toBe(
      "no wins",
    );
    expect(detailRows(result(0.5, 0.4))[0]).toEqual(["Won", "50%", "40%"]);
    expect(unresolvedNote(result(0.5, 0.49, 0.01))).toBeNull();
    expect(unresolvedNote(result(0.4, 0.4, 0.2))).toContain("20% of games");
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

  function setup(over: Partial<MatchupPorts> = {}) {
    document.body.innerHTML = `<div id="matchupsPanel"><details><summary>Matchup Lab</summary><div id="matchupsArea"></div></details></div>`;
    const ports: MatchupPorts = {
      ready: () => true,
      signedIn: () => true,
      myDecks: vi.fn(async () => [option("m1", "mine", "My Bears")]),
      opponents: vi.fn(async () => [option("p1", "precon", "Their Bears")]),
      build: vi.fn((o: DeckOption) => deck(o.label)),
      ...over,
    };
    const feature = mount(document.getElementById("matchupsPanel")!, ports);
    return { ports, feature, area: document.getElementById("matchupsArea")! };
  }

  it("asks signed-out visitors to sign in and loads nothing", async () => {
    const { ports, feature, area } = setup({ signedIn: () => false });
    await feature.refresh();
    expect(area.textContent).toContain("Sign in");
    expect(ports.myDecks).not.toHaveBeenCalled();
    feature.destroy();
  });

  it("loads the decks, runs the matchup and shows the result", async () => {
    vi.useFakeTimers();
    const { ports, feature, area } = setup();
    await feature.refresh();
    expect(area.querySelector<HTMLSelectElement>("#muMine")?.value).toBe("m1");
    area.querySelector<HTMLButtonElement>("#muRunBtn")!.click();
    expect(area.textContent).toContain("Simulating");
    vi.runAllTimers();
    expect(ports.build).toHaveBeenCalledTimes(2);
    expect(area.querySelector(".mu-headline")?.textContent).toMatch(/400 simulated games/);
    expect(area.querySelectorAll(".mu-table tbody tr").length).toBe(8);
    feature.destroy();
    vi.useRealTimers();
  });

  it("explains when a deck is too small to play", async () => {
    vi.useFakeTimers();
    const { feature, area } = setup({
      build: () => buildMatchDeck("Tiny", [{ qty: 20, card: forest }], [], "G", []),
    });
    await feature.refresh();
    area.querySelector<HTMLButtonElement>("#muRunBtn")!.click();
    vi.runAllTimers();
    expect(area.textContent).toContain("fewer than 40 cards");
    feature.destroy();
    vi.useRealTimers();
  });
});
