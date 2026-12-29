// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { giveAward, takeBackAward } from "../../services/cloud/badges";
import type { PodMember } from "../../services/cloud/types";
import { on } from "../../services/events";
import { closeAllModals } from "../../ui/modal";
import { openGiveBadge, renderPodBadges } from "./badges";
import type { Pod } from "./state";

vi.mock("../../services/cloud/badges", () => ({ giveAward: vi.fn(), takeBackAward: vi.fn() }));
vi.mock("../../services/report-error", () => ({ reportError: vi.fn() }));

const pod = { id: "p1", name: "Crew" } as Pod;
const ben = {
  uid: "ben",
  displayName: "Ben",
  displayLabel: "Ben",
  badges: { mise: { at: 1, found: 1 } },
  awards: { villain: { at: 2, by: "me", byName: "Ann", note: "" } },
} as unknown as PodMember;
const query = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!;
const settle = () => new Promise((resolve) => setTimeout(resolve));

beforeEach(() => vi.resetAllMocks());
afterEach(() => {
  closeAllModals();
  document.body.replaceChildren();
});

it("gives the chosen badge with its reason, and keeps the dialog when saving fails", async () => {
  const changed = vi.fn(async () => {});
  vi.mocked(giveAward).mockRejectedValueOnce(new Error("offline"));
  openGiveBadge(pod, ben, changed);
  expect(document.querySelectorAll("#giveBadgeOverlay .badge-tile")).toHaveLength(12);
  expect(document.querySelector("[data-give]")).toBeNull();
  query("[data-badge=snack-hero]").click();
  query<HTMLInputElement>("#badgeNoteInput").value = "Brownies";
  query("[data-give]").click();
  await settle();
  expect(query("#giveBadgeOverlay").textContent).toContain("Could not save: offline");
  expect(changed).not.toHaveBeenCalled();
  query("[data-give]").click();
  await settle();
  expect(giveAward).toHaveBeenLastCalledWith("p1", "ben", "snack-hero", "Brownies");
  expect(changed).toHaveBeenCalledOnce();
  expect(document.querySelector("#giveBadgeOverlay")).toBeNull();
});

it("takes back a badge the member already has", async () => {
  openGiveBadge(pod, ben, async () => {});
  query("[data-badge=villain]").click();
  expect(query("[data-give]").textContent).toContain("Take back Villain");
  query("[data-give]").click();
  await settle();
  expect(takeBackAward).toHaveBeenCalledWith("p1", "ben", "villain");
});

it("offers a badge as avatar only to the player who has it", () => {
  const chosen = vi.fn();
  const off = on("profile:avatar", chosen);
  const outer = document.body.appendChild(document.createElement("div"));
  outer.append(Object.assign(document.createElement("div"), { id: "podBadges" }));
  renderPodBadges(outer, [ben], "me");
  query("[data-badge=mise]").click();
  expect(document.querySelector(".badge-use")).toBeNull();
  renderPodBadges(outer, [ben], "ben");
  query("[data-badge=mise]").click();
  query(".badge-use").click();
  expect(chosen).toHaveBeenCalledWith({ badge: "mise" });
  off();
});
