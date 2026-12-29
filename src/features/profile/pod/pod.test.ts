// The pod profile as a whole: loading, tabs, and the deck card that opens on top of it.
// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { buildLookupIndexes } from "../../../cards/lookup.ts";
import { analyzeDeck } from "../../../engine/analyze.ts";
import { createEngineContext } from "../../../engine/context.ts";
import { fetchCardImagesBatch } from "../../../services/card-art.ts";
import { loadAllChronicles } from "../../../services/cloud/chronicles.ts";
import { loadPodmateDecks } from "../../../services/cloud/decks.ts";
import { loadPodMembers } from "../../../services/cloud/members.ts";
import { closeAllModals } from "../../../ui/modal.ts";
import { closeTryADeckModal, openTadOverlay } from "../../../ui/tad-modal.ts";
import { configurePublicProfileRuntime, type PublicProfileRuntime } from "../public-runtime.ts";
import { openPodProfileOverlay } from "./index.ts";

vi.mock("../../../services/cloud/session.ts", () => ({ getCurrentUser: () => ({ uid: "me" }) }));
vi.mock("../../../services/cloud/decks.ts", () => ({ loadPodmateDecks: vi.fn() }));
vi.mock("../../../services/cloud/members.ts", () => ({ loadPodMembers: vi.fn() }));
vi.mock("../../../services/cloud/chronicles.ts", () => ({ loadAllChronicles: vi.fn() }));
vi.mock("../../../services/report-error.ts", () => ({ reportError: vi.fn() }));
vi.mock("../../../services/card-art.ts", () => ({
  artCredit: (names: string[]) => (names.length ? "Art by Ann" : ""),
  fetchCardImagesBatch: vi.fn(),
}));

const agg = analyzeDeck(createEngineContext({ cards: [], spellbook: null, winRates: [] }), []);
const member = (uid: string, displayName: string) => ({
  uid,
  displayName,
  displayLabel: displayName,
  nameClash: false,
  role: "member" as const,
  joinedAt: 0,
});
const NAME = "<img src=x onerror=alert(1)>";
let runtime: PublicProfileRuntime;

beforeEach(() => {
  document.body.replaceChildren();
  runtime = {
    isDbReady: () => true,
    getIndexes: () => buildLookupIndexes([]),
    loadSavedDecks: () => ({ one: { list: "1 Mine", commander: "Mine", docId: "d1" } }),
    dropLinkedDuplicates: (decks) => decks,
    analyzeOneList: vi.fn((_list: string, _player: string, commander: string) => ({
      agg,
      name: commander,
      commanderLabel: commander,
      commanders: [commander],
      style: "Midrange",
      pace: 5,
      commandSpark: commander === "Mine" ? 6 : 4,
      scores: { speed: 5, consistency: 5, versatility: 5, disruption: 4, powerLevel: 5 },
    })),
    fetchCardImageUrl: vi.fn(async () => null),
    openTadOverlay: () => openTadOverlay(),
    closeTryADeckModal: vi.fn(() => closeTryADeckModal()),
    chartDeck: vi.fn(),
    podColors: ["red", "blue"],
  };
  configurePublicProfileRuntime(runtime);
  vi.mocked(loadPodMembers)
    .mockReset()
    .mockResolvedValue([member("me", "Me"), member("s", NAME)]);
  vi.mocked(loadPodmateDecks).mockResolvedValue({
    x: { list: "1 Theirs", commander: "Theirs", player: "", savedAt: 1, secret: false, docId: "x" },
  });
  vi.mocked(loadAllChronicles)
    .mockReset()
    .mockResolvedValue([
      {
        id: "b",
        date: "",
        notes: "",
        createdAt: Date.now(),
        loggedBy: "Me",
        gatheringId: null,
        gatheringTitle: null,
        participants: ["me", "s"],
        decks: [
          { uid: "me", commander: "Mine" },
          { uid: "s", commander: "Theirs" },
        ],
        winnerDeck: 1,
        feedbackResponses: [],
      },
    ]);
  vi.mocked(fetchCardImagesBatch).mockResolvedValue({
    urlMap: { get: () => "https://cards.example/a.jpg", getOther: () => undefined },
    notFound: [],
  });
});
afterEach(() => closeAllModals());

const page = () => document.getElementById("podProfileContent")!;
const tab = (key: string) =>
  page().querySelector<HTMLButtonElement>(`[data-pod-tab="${key}"]`)!.click();

async function open(): Promise<void> {
  openPodProfileOverlay({ id: "pod", name: "My pod" });
  await vi.waitFor(() => expect(page().querySelector(".pod-credit")).not.toBeNull());
}

it("fills every tab, showing player names as text", async () => {
  await open();
  expect(page().querySelector(".pod-figures")!.textContent!.replace(/\s+/g, " ")).toContain(
    "2Decks",
  );
  expect(page().textContent).toContain("Pod superlatives");
  tab("decks");
  expect(page().querySelectorAll(".pod-dot")).toHaveLength(2);
  expect(page().querySelectorAll(".pod-rung")).toHaveLength(2);
  expect(page().textContent).toContain(NAME);
  expect(page().querySelector("img[src='x']")).toBeNull();
  tab("style");
  expect(page().textContent).toContain("How we win");
  tab("battles");
  expect(page().querySelector(".pod-step-1")!.textContent).toContain("100%");
  expect(page().querySelector(".pod-standings tbody tr")!.textContent).toContain("0%");
  tab("versus");
  expect(page().querySelectorAll(".pod-versus select")).toHaveLength(2);
  expect(page().textContent).toContain("shared 1 battle.");
  expect(page().querySelectorAll(".pod-face img")).toHaveLength(2);
  expect(page().querySelectorAll(".pod-clash li")).toHaveLength(7);
});

it("leaves whole card images alone until Style opens", async () => {
  await open();
  const wholeCards = () =>
    vi.mocked(fetchCardImagesBatch).mock.calls.filter(([, size]) => size !== "art_crop");
  vi.mocked(fetchCardImagesBatch).mockClear();
  tab("battles");
  expect(wholeCards()).toHaveLength(0);
});

it("highlights one player's decks", async () => {
  await open();
  tab("decks");
  page().querySelector<HTMLButtonElement>(".pod-chip")!.click();
  expect(page().querySelectorAll(".pod-dot.pod-dim")).toHaveLength(1);
  expect(page().querySelectorAll(".pod-radar-shape")).toHaveLength(2);
});

it("swaps the players when Versus picks the one already on the other side", async () => {
  await open();
  tab("versus");
  const [first, second] = page().querySelectorAll<HTMLSelectElement>(".pod-versus select");
  const [a, b] = [first!.value, second!.value];
  first!.value = b;
  first!.dispatchEvent(new Event("change"));
  expect([first!.value, second!.value]).toEqual([b, a]);
});

const card = () => document.getElementById("podDeckOverlay");
async function openDot(): Promise<Element> {
  await open();
  tab("decks");
  const dot = page().querySelector(".pod-dot")!;
  dot.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  expect(card()!.textContent).toContain("Command Spark");
  return dot;
}

it.each([
  ["Close", () => card()!.querySelector<HTMLButtonElement>(".tad-close")!.click()],
  ["a click outside", () => card()!.click()],
  [
    "Escape",
    () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })),
  ],
])("returns to the same chart after %s, without loading again", async (_name, dismiss) => {
  const dot = await openDot();
  dismiss();
  expect(card()).toBeNull();
  expect(dot.isConnected).toBe(true);
  expect(loadPodMembers).toHaveBeenCalledOnce();
  expect(runtime.chartDeck).not.toHaveBeenCalled();
});

it("highlights the owner's decks from the deck card, back on the same chart", async () => {
  await openDot();
  document.getElementById("podDeckHighlightBtn")!.click();
  expect(card()).toBeNull();
  expect(page().querySelectorAll(".pod-dot.pod-dim")).toHaveLength(1);
  // The same choice shows on both rows of player buttons.
  expect(page().querySelectorAll('.pod-chip[aria-pressed="true"]')).toHaveLength(2);
});

it("charts the deck's original list and closes the profile", async () => {
  await openDot();
  document.getElementById("podDeckChartBtn")!.click();
  expect(document.querySelector(".tad-overlay")).toBeNull();
  expect(runtime.chartDeck).toHaveBeenCalledWith(
    expect.objectContaining({
      _rawList: "1 Mine",
      _rawCommander: "Mine",
      _ownerUid: "me",
      _docId: "d1",
    }),
  );
});

it("still shows the decks when the battles can't be read", async () => {
  vi.mocked(loadAllChronicles).mockRejectedValue(new Error("offline"));
  await open();
  expect(page().textContent).toContain("Pod superlatives");
  tab("battles");
  expect(page().textContent).toContain("couldn't be loaded");
});

it("stops when the profile is closed while it loads", async () => {
  openPodProfileOverlay({ id: "pod", name: "My pod" });
  closeTryADeckModal();
  vi.mocked(fetchCardImagesBatch).mockClear();
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(fetchCardImagesBatch).not.toHaveBeenCalled();
});
