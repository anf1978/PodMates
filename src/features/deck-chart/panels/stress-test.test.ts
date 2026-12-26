// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CardRecord } from "../../../cards/tuple.ts";
import { readAnswers } from "../../../engine/index.ts";
import { blindSpotSummary, renderStressTest } from "./stress-test.ts";

const card = (n: string, t: string, o = "", extra = {}) =>
  ({ n, t, o, m: 2, c: "{1}{G}", ci: "G", pw: "4", tg: "4", ...extra }) as CardRecord;
const boss = card("Boss <b>", "Legendary Creature — Bear");
const deck = [
  { qty: 1, card: boss },
  { qty: 40, card: card("Forest", "Basic Land — Forest", "({T}: Add {G}.)", { c: "", m: 0 }) },
  { qty: 50, card: card("Bear", "Creature — Bear") },
  { qty: 9, card: card("Kill <i>", "Instant", "Destroy target creature.") },
];

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("Stress Test panel", () => {
  it("names the blind spots", () => {
    expect(blindSpotSummary(readAnswers(deck, [boss.n]))).toBe(
      "Nothing in this deck answers wide boards, artifacts, enchantments, planeswalkers, graveyards or spells on the stack.",
    );
  });
  it("draws the answers at once and the simulation afterwards", () => {
    vi.useFakeTimers();
    document.body.innerHTML = `<div id="stressTestPanel" hidden><div id="stressTestArea"></div></div>`;
    const area = document.getElementById("stressTestArea")!;
    renderStressTest(deck, [boss], []);
    expect(document.getElementById("stressTestPanel")!.hidden).toBe(false);
    expect(area.textContent).toContain("Playing 200 games");
    expect(area.querySelector(".dc-st-cards")).toBeNull();
    const row = area.querySelector<HTMLDetailsElement>("details.dc-st-row")!;
    row.open = true;
    row.dispatchEvent(new Event("toggle"));
    expect(area.querySelector("[data-card-name='Kill <i>']")?.textContent).toBe("Kill <i>");
    vi.runAllTimers();
    expect(area.textContent).toContain("this deck wins around turn");
  });
  it("says so when there is no commander", () => {
    document.body.innerHTML = `<div id="stressTestPanel" hidden><div id="stressTestArea"></div></div>`;
    renderStressTest(deck, [], []);
    expect(document.body.textContent).toContain("Not measured");
  });
});
