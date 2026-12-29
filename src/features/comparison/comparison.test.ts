// State thresholds and real comparison/detail lifecycle with a small engine-derived deck.
// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from "vitest";
import { cardFromTuple } from "../../cards/tuple";
import { buildLookupIndexes } from "../../cards/lookup";
import { createEngineContext } from "../../engine";
import { analyzeList } from "../../services/deck-analysis";
import { closeTryADeckModal } from "../../ui/tad-modal";
import {
  tableState,
  analyzePaceInteractionRisks,
  generatePodSummary,
  type ComparisonDeck,
} from "./state";
import { buildBalanceNudges } from "./guidance";
import { mount } from "./index";
import { frameTier } from "./balance-view";
const cards = [
  cardFromTuple(["Sol Ring", "Artifact", "{T}: Add {C}{C}.", "{1}", "", 1, "", "u"], {
    gameChanger: false,
    banned: false,
  }),
];
const input = {
  context: createEngineContext({ cards, spellbook: null, winRates: [] }),
  indexes: buildLookupIndexes(cards),
  detectCommander: () => [],
};
function deck(name: string, spark: number): ComparisonDeck {
  return {
    ...analyzeList("1 Sol Ring", "", "", input)!,
    name,
    commanderLabel: name,
    commandSpark: spark,
    color: "#E0B24D",
  };
}
afterEach(() => {
  closeTryADeckModal();
  document.body.replaceChildren();
});
it("sorts without mutating input and preserves alignment/nudge thresholds", () => {
  const a = deck("A", 4),
    b = deck("B", 4.7),
    original = [a, b];
  const state = tableState(original);
  expect(original).toEqual([a, b]);
  expect(state.decks).toEqual([b, a]);
  expect(state.label).toBe("Well Balanced");
  expect(buildBalanceNudges([a, deck("Close", 4.69)])?.skipReason).toContain("already close");
  expect(buildBalanceNudges(original)?.high?.label).toBe("B");
  expect(tableState([a, deck("High", 6)]).label).toBe("High Variance");
});
it("identifies sudden and low-agency tables without changing any score", () => {
  const fast = deck("Fast", 5),
    quiet = deck("Quiet", 5),
    control = deck("Control", 5);
  fast.pace = 9;
  quiet.pace = control.pace = 3;
  fast.scores.disruption = control.scores.disruption = 7;
  quiet.scores.disruption = 2;
  const risks = analyzePaceInteractionRisks([fast, quiet, control]);
  expect(risks).toHaveLength(3);
  expect(risks[0]).toContain("could end the game before Quiet and Control");
  expect(risks[1]).toContain("long, low-agency night");
  expect(risks[2]).toContain("Quiet has very low interaction");
  expect(generatePodSummary([fast, quiet, control])).toContain("strong Venom");
});
it("escapes player/deck text, opens the sorted deck and cancels dismissed async details", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  host.scrollIntoView = vi.fn();
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const view = mount(host, { loadDatasets: () => pending, archetype: () => null });
  const first = deck("<b>A</b>", 6),
    second = deck("B", 4);
  view.show([second, first]);
  expect(host.querySelector("#podRankArea b")).toBeNull();
  host.querySelector<HTMLElement>("[data-pod-deck-index]")!.click();
  expect(document.querySelector("#tadOverlay")?.textContent).toContain("Loading...");
  closeTryADeckModal();
  release();
  await pending;
  await Promise.resolve();
  expect(document.querySelector("#tadOverlay")).toBeNull();
  host.querySelector<HTMLElement>("[data-pod-deck-index]")!.click();
  await Promise.resolve();
  expect(document.querySelector("#tadOverlay h2")?.textContent).toBe("<b>A</b>");
  view.destroy();
  expect(host.textContent).toBe("");
});

it("frames the table by its balance and crowns only the top deck as Archmage", () => {
  expect(frameTier("Well Balanced")).toBe("calm");
  expect(frameTier("Moderate Spread")).toBe("gilded");
  expect(frameTier("High Variance")).toBe("storm");
  const host = document.createElement("div");
  document.body.append(host);
  const view = mount(host, { loadDatasets: () => Promise.resolve(), archetype: () => null });
  view.show([deck("Low", 3), deck("Top", 8), deck("Mid", 5)]);
  expect(host.classList.contains("cmp-reveal")).toBe(true);
  expect(host.querySelector(".cmp-frame-storm")).not.toBeNull();
  expect(host.querySelectorAll(".cmp-frame-storm .cmp-sparks i").length).toBe(6);
  const badges = host.querySelectorAll(".cmp-archmage-badge");
  expect(badges.length).toBe(2);
  expect(host.querySelector(".cmp-archmage")?.textContent).toContain("Top");
  expect(host.querySelector(".cmp-archmage-card")?.textContent).toContain("Top");
  view.destroy();
});

it("opens on the line-up, with a card per deck and an answer on every closed panel", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const view = mount(host, { loadDatasets: () => Promise.resolve(), archetype: () => null });
  view.show([
    { ...deck("Low", 3), uid: "u1", playerName: "Bo" },
    { ...deck("Top", 8), uid: null, playerName: "Guest" },
  ]);
  expect(host.firstElementChild!.querySelectorAll(".cmp-slice")).toHaveLength(2);
  const cards = [...host.querySelectorAll<HTMLElement>("#podSummaryBanner .cmp-card")];
  expect(cards.map((card) => card.querySelector("b")!.textContent)).toEqual(["Guest", "Bo"]);
  expect(cards[1]!.querySelector("pm-avatar")!.getAttribute("uid")).toBe("u1");
  expect(host.querySelector("#pvAlignment")!.textContent).toBe("High Variance · spread 5.0");
  expect(host.querySelector("#pvSeats")!.textContent).toContain("Strongest: Guest");
  for (const slot of host.querySelectorAll(".pv")) expect(slot.textContent, slot.id).not.toBe("");
  cards[0]!.click();
  await Promise.resolve();
  await Promise.resolve();
  expect(document.querySelector("#tadOverlay h2")?.textContent).toBe("Top");
  view.destroy();
});
