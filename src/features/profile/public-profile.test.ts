// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeDeck } from "../../engine/analyze.ts";
import { createEngineContext } from "../../engine/context.ts";
import { buildLookupIndexes } from "../../cards/lookup.ts";
import type { CardRecord } from "../../cards/tuple.ts";
import { loadPodmateDecks } from "../../services/cloud/decks.ts";
import { loadPodMembers } from "../../services/cloud/members.ts";
import { loadAllChronicles } from "../../services/cloud/chronicles.ts";
import {
  assignPlayerColors,
  computeProfileColorBreakdown,
  computeProfileTypeBreakdown,
  computeProfileVibeTrait,
  primaryTypeTotalsForDeck,
} from "./public-analytics.ts";
import {
  analyzeDecksForProfile,
  computeMostUsedCommander,
  getPlayerRawDecksForProfile,
  getPodRawDecksForProfile,
} from "./public-data.ts";
import { configurePublicProfileRuntime, type PublicProfileRuntime } from "./public-runtime.ts";
import { openPlayerProfileOverlay, renderPlayerProfileContent } from "./public-view.ts";
import type { PublicProfileAnalysis, PublicProfileDeck } from "./public-types.ts";
import { loadMyPods } from "../../services/cloud/pods.ts";
import type { ChronicleDoc } from "../../services/cloud/types.ts";

const session = vi.hoisted(() => ({ uid: "me" as string | null }));
vi.mock("../../services/cloud/session.ts", () => ({
  getCurrentUser: () => (session.uid ? { uid: session.uid } : null),
}));
vi.mock("../../services/cloud/decks.ts", () => ({ loadPodmateDecks: vi.fn() }));
vi.mock("../../services/cloud/pods.ts", () => ({ loadMyPods: vi.fn() }));
vi.mock("../../services/cloud/members.ts", () => ({ loadPodMembers: vi.fn() }));
vi.mock("../../services/cloud/chronicles.ts", () => ({ loadAllChronicles: vi.fn() }));

const pod = (id: string, memberIds: string[]) =>
  ({ id, memberIds }) as Awaited<ReturnType<typeof loadMyPods>>[number];

function analysis(overrides: Partial<PublicProfileAnalysis> = {}): PublicProfileAnalysis {
  return {
    agg: analyzeDeck(createEngineContext({ cards: [], spellbook: null, winRates: [] }), []),
    name: "Commander",
    commanderLabel: "Commander",
    commanders: ["Commander"],
    style: "Midrange",
    pace: 5,
    scores: { disruption: 4 },
    ...overrides,
  };
}

function card(name: string, ci: string): CardRecord {
  return {
    n: name,
    ci,
    t: "Legendary Creature",
    o: "",
    c: "",
    m: 1,
    p: "",
    r: "rare",
    g: false,
    b: false,
  };
}

function chronicle(decks: unknown[]): ChronicleDoc & { id: string } {
  return {
    id: "battle",
    decks,
    date: "",
    notes: "",
    createdAt: 0,
    loggedBy: "me",
    gatheringId: null,
    gatheringTitle: null,
    participants: [],
    feedbackResponses: [],
  };
}

function member(uid: string, displayName: string, nameClash = false) {
  return {
    uid,
    displayName,
    displayLabel: displayName,
    nameClash,
    role: "member" as const,
    joinedAt: 0,
  };
}

let saved: Record<string, PublicProfileDeck>;
let runtime: PublicProfileRuntime;
let modal: HTMLElement;

beforeEach(() => {
  vi.resetAllMocks();
  session.uid = "me";
  saved = {};
  modal = document.createElement("div");
  document.body.replaceChildren(modal);
  runtime = {
    isDbReady: () => true,
    getIndexes: () => buildLookupIndexes([]),
    loadSavedDecks: () => saved,
    dropLinkedDuplicates: (decks) => decks,
    analyzeOneList: vi.fn(() => analysis()),
    openTadOverlay: () => ({ modal }),
    closeTryADeckModal: vi.fn(),
    chartDeck: vi.fn(),
  };
  configurePublicProfileRuntime(runtime);
  vi.mocked(loadAllChronicles).mockResolvedValue([]);
  vi.mocked(loadPodMembers).mockResolvedValue([]);
  vi.mocked(loadMyPods).mockResolvedValue([pod("pod", ["me"])]);
  vi.mocked(loadPodmateDecks).mockResolvedValue({});
});

describe("public profile collection analytics", () => {
  it("counts multi-type cards once, with quantity, so pie shares sum to 100%", () => {
    const deck = analysis();
    deck.agg.cardsByType = {
      Creature: [{ name: "Artifact Creature", qty: 2 }],
      Artifact: [
        { name: "Artifact Creature", qty: 2 },
        { name: "Ring", qty: 1 },
      ],
      Land: [{ name: "Forest", qty: 3 }],
    };
    expect(primaryTypeTotalsForDeck(deck.agg)).toEqual({ Creature: 2, Artifact: 1, Land: 3 });
    const result = computeProfileTypeBreakdown([deck]);
    expect(result.map((entry) => entry.type)).toEqual(["Land", "Creature", "Artifact"]);
    expect(result.reduce((sum, entry) => sum + entry.pct, 0)).toBeCloseTo(100);
  });

  it("uses colored pips and colorless nonland cards, not literal colorless pips", () => {
    const deck = analysis();
    deck.agg.manaPipsRequired = { W: 6, U: 2, C: 99 };
    deck.agg.colorlessNonlandCount = 2;
    expect(computeProfileColorBreakdown([deck])).toEqual([
      { color: "W", pct: 60 },
      { color: "U", pct: 20 },
      { color: "C", pct: 20 },
    ]);
    expect(computeProfileColorBreakdown([])).toEqual([]);
    expect(computeProfileTypeBreakdown([])).toEqual([]);
  });

  it("shares a deck's point between the types on its own chart and names every type level at the top", () => {
    const deck = (label: string) => analysis({ tableFeel: { label } });
    // Under full points for both halves Spike won here, though no deck is only Spike.
    const mixed = [
      deck("Timmy/Spike"),
      deck("Johnny/Spike"),
      deck("Johnny/Spike"),
      deck("Johnny (the rogue)"),
    ];
    expect(computeProfileVibeTrait(mixed)).toBe("Johnny");
    expect(computeProfileVibeTrait([deck("Spike/Johnny")])).toBe("Johnny/Spike");
    expect(computeProfileVibeTrait([deck("Timmy (the griefer subtype)")])).toBe("Timmy");
    expect(computeProfileVibeTrait([deck("Blorbo"), deck("The honest generalist")])).toBeNull();
    expect(computeProfileVibeTrait([])).toBeNull();
  });

  it("keeps repeated owners one color but disambiguates accounts sharing a name", () => {
    const result = assignPlayerColors([
      { _ownerUid: "a", _ownerName: "Alex" },
      { _ownerUid: "a", _ownerName: "Alex" },
      { _ownerUid: "b", _ownerName: "Alex" },
      { _ownerUid: "c", _ownerName: "Sam" },
    ]);
    expect(Object.keys(result.colorMap)).toEqual(["a", "b", "c"]);
    expect(new Set(Object.values(result.colorMap)).size).toBe(3);
    expect(result.owners).toHaveLength(3);
  });
});

describe("public profile data boundaries", () => {
  it("excludes own secret decks from analytics and preserves the source list and owner", async () => {
    saved = {
      shared: { list: "1 Shared", commander: "Commander", player: "Old label" },
      hidden: { list: "1 Secret", commander: "Hidden", secret: true },
    };
    const raw = await getPlayerRawDecksForProfile("me");
    expect(raw).toHaveLength(1);
    const result = analyzeDecksForProfile([
      { ...raw[0], _ownerUid: "me", _ownerName: "Real name" },
    ]);
    expect(result[0]).toMatchObject({
      _rawList: "1 Shared",
      _rawCommander: "Commander",
      _ownerUid: "me",
      _ownerName: "Real name",
    });
    expect(runtime.analyzeOneList).toHaveBeenCalledOnce();
    expect(loadPodmateDecks).not.toHaveBeenCalled();
  });

  it("attributes pod decks to real member records rather than free-text saved labels", async () => {
    saved = { one: { list: "1 Card", commander: "Commander", player: "Someone else" } };
    vi.mocked(loadPodMembers).mockResolvedValue([
      member("me", "Real name"),
      member("other", "Other"),
    ]);
    vi.mocked(loadPodmateDecks).mockRejectedValue(new Error("not shared"));
    expect(await getPodRawDecksForProfile("pod")).toEqual([
      { ...saved.one, _ownerUid: "me", _ownerName: "Real name" },
    ]);
    vi.mocked(loadPodMembers).mockRejectedValue(new Error("unavailable"));
    expect(await getPodRawDecksForProfile("pod")).toEqual([]);
  });

  it("matches logged accounts despite renamed players, rejecting ambiguous historical names", async () => {
    vi.mocked(loadPodMembers).mockResolvedValue([member("me", "Alex", true)]);
    vi.mocked(loadAllChronicles).mockResolvedValue([
      chronicle([
        { uid: "me", player: "Old Alex", commander: "Mine" },
        { uid: "other", player: "Alex", commander: "Theirs" },
        { player: "Alex", commander: "Theirs" },
        { player: "Alex", commander: "Theirs" },
      ]),
    ]);
    expect(await computeMostUsedCommander("Alex", [], "me")).toBe("Mine");
  });

  it("adds up every shared pod's battles, however the commander was written, and skips the rest", async () => {
    vi.mocked(loadMyPods).mockResolvedValue([
      pod("a", ["me"]),
      pod("b", ["me"]),
      pod("elsewhere", ["other"]),
    ]);
    const mine = (commander: string) => chronicle([{ uid: "me", player: "Alex", commander }]);
    const logs: Record<string, ReturnType<typeof chronicle>[]> = {
      a: [mine("Uril"), mine("Uril"), mine("Tymna / Thrasios")],
      b: [mine("Thrasios / Tymna"), mine("tymna/thrasios")],
    };
    vi.mocked(loadAllChronicles).mockImplementation(async (id) => logs[id]!);
    expect(await computeMostUsedCommander("Alex", [], "me")).toBe("Tymna / Thrasios");
    expect(vi.mocked(loadAllChronicles).mock.calls.map(([id]) => id)).not.toContain("elsewhere");
  });

  it("breaks battle-count ties using commander colour identity and falls back to unique old names", async () => {
    runtime.getIndexes = () =>
      buildLookupIndexes([card("White commander", "W"), card("Blue commander", "U")]);
    vi.mocked(loadPodMembers).mockResolvedValue([member("me", "Alex")]);
    vi.mocked(loadAllChronicles).mockResolvedValue([
      chronicle([
        { player: "Alex", commander: "Blue commander" },
        { player: "Alex", commander: "White commander" },
      ]),
    ]);
    expect(
      await computeMostUsedCommander(
        "Alex",
        [
          { color: "W", pct: 80 },
          { color: "U", pct: 20 },
        ],
        "me",
      ),
    ).toBe("White commander");
    vi.mocked(loadAllChronicles).mockRejectedValue(new Error("unavailable"));
    expect(await computeMostUsedCommander("Alex", [], "me")).toBeNull();
  });
});

it("renders own secret-deck count without analyzing secrets or interpreting player text as markup", async () => {
  saved = {
    shared: { list: "1 Shared", commander: "Commander" },
    hidden: { list: "1 Secret", commander: "Hidden", secret: true },
  };
  await renderPlayerProfileContent(modal, "me", "<img src=x onerror=alert(1)>");
  expect(modal.textContent).toContain("2 decks charted (1 secret)");
  expect(modal.textContent).toContain("<img src=x onerror=alert(1)>");
  expect(modal.querySelector("img")).toBeNull();
  expect(runtime.analyzeOneList).toHaveBeenCalledOnce();
});

it("heads a profile without battles with the newest deck, not the first by archetype", async () => {
  saved = {
    old: { list: "1 A", commander: "Aardvark", savedAt: 1 },
    fresh: { list: "1 Z", commander: "Zebra", savedAt: 2 },
  };
  vi.mocked(runtime.analyzeOneList).mockImplementation((_list, _player, commander) =>
    analysis({ commanderLabel: commander, commanders: [commander] }),
  );
  await renderPlayerProfileContent(modal, "me", "Alex");
  expect(modal.querySelector(".pp-commander-name")!.textContent).toContain("Zebra");
});

it("opens over an open pod, and Close goes back to the pod", () => {
  modal.id = "tadOverlay";
  const opened: unknown[] = [];
  const layer = document.createElement("div");
  runtime.openTadOverlay = (options) => {
    opened.push(options);
    layer.id = options?.id ?? "";
    document.body.append(layer);
    return { modal: layer };
  };
  openPlayerProfileOverlay("friend", "Bo", null);
  expect(opened).toEqual([{ stacked: true, id: "playerProfileOverlay" }]);
  layer.querySelector<HTMLElement>(".tad-close")!.click();
  expect(runtime.closeTryADeckModal).not.toHaveBeenCalled();
  expect(modal.isConnected).toBe(true);
});
