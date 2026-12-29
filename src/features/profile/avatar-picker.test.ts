// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const cloud = vi.hoisted(() => ({
  updateMyAvatar: vi.fn<(avatar: unknown) => Promise<boolean>>(async () => true),
  loadMyBadges: vi.fn(async () =>
    heldBadges([
      { uid: "me", name: "Me", badges: { mise: { at: 1, found: 1 }, toxic: { at: 2, found: 2 } } },
    ]),
  ),
  loadMyPods: vi.fn(async () => [{ id: "p" }]),
  loadPodMembers: vi.fn(async () => [
    { uid: "me", displayName: "Me" },
    { uid: "sam", displayName: "Sam", displayLabel: "Sam" },
  ]),
}));
vi.mock("../../services/cloud/profile", () => ({ updateMyAvatar: cloud.updateMyAvatar }));
vi.mock("../../services/cloud/pods", () => ({ loadMyPods: cloud.loadMyPods }));
vi.mock("../../services/cloud/members", () => ({ loadPodMembers: cloud.loadPodMembers }));
vi.mock("../../services/badges", () => ({ loadMyBadges: cloud.loadMyBadges }));
vi.mock("./account", () => ({ errorMessage: (error: Error) => error.message }));

import { rememberAvatars, type Avatar } from "../../ui/avatar-model";
import { heldBadges } from "../../ui/badge-model";
import { closeTryADeckModal } from "../../ui/tad-modal";
import { dragged, openAvatarPicker, surpriseAvatar } from "./avatar-picker";

const base: Avatar = {
  kind: "symbol",
  symbol: "wolf",
  card: "",
  x: 50,
  y: 50,
  zoom: 2,
  color: "teal",
  frame: "round",
};
const find = <T extends HTMLElement>(selector: string) =>
  document.querySelector<T>(`#avatarOverlay ${selector}`)!;

beforeEach(() => {
  rememberAvatars([
    { uid: "me", avatar: base },
    { uid: "sam", avatar: { ...base, color: "rose" } },
  ]);
});
afterEach(() => {
  closeTryADeckModal();
  vi.clearAllMocks();
});

it("previews choices, names podmates' colours and saves only on Save", async () => {
  openAvatarPicker("me", "Alex");
  await vi.waitFor(() =>
    expect(find('[data-color="rose"]').getAttribute("aria-label")).toBe("Rose, used by Sam"),
  );
  expect(find('[data-color="teal"]').getAttribute("aria-label")).toBe("Teal");
  find('[data-symbol="crown"]').click();
  find('[data-color="rose"]').click();
  find('[data-frame="hexagon"]').click();
  expect(find("#avatarPreview .pm-av").style.getPropertyValue("--av-shape")).toContain("polygon");
  expect(document.querySelector("#avatarOverlay")!.textContent).toContain(
    "Sam uses this colour too",
  );
  expect(cloud.updateMyAvatar).not.toHaveBeenCalled();
  find("#avatarSaveBtn").click();
  await vi.waitFor(() => expect(document.querySelector("#avatarOverlay")).toBeNull());
  expect(cloud.updateMyAvatar).toHaveBeenCalledWith({
    ...base,
    symbol: "crown",
    color: "rose",
    frame: "hexagon",
  });
});

it("asks for a card before saving card art, and keeps the dialog when saving fails", async () => {
  openAvatarPicker("me", "Alex");
  find('[data-avatar-kind="art"]').click();
  expect(find(".avatar-art").hidden).toBe(false);
  find("#avatarSaveBtn").click();
  expect(find(".avatar-status").textContent).toBe("Choose a card first.");
  expect(cloud.updateMyAvatar).not.toHaveBeenCalled();
  cloud.updateMyAvatar.mockRejectedValueOnce(new Error("offline"));
  find('[data-avatar-kind="initials"]').click();
  find("#avatarSaveBtn").click();
  await vi.waitFor(() =>
    expect(find(".avatar-status").textContent).toBe("Could not save: offline"),
  );
  expect(find<HTMLButtonElement>("#avatarSaveBtn").disabled).toBe(false);
});

it("surprises with a new symbol in a colour no podmate uses", () => {
  const taken = new Map([["amber" as const, ["Sam"]]]);
  const next = surpriseAvatar(base, taken, () => 0);
  expect(next).toMatchObject({ kind: "symbol", color: "sky", frame: "round" });
  expect(next.symbol).not.toBe("wolf");
});

it("moves the art with the finger, and stays inside the picture", () => {
  const moved = dragged(base, 0.1, 0.1);
  expect(moved.x).toBeLessThan(50);
  expect(moved.y).toBeCloseTo(40);
  expect(dragged(base, -9, -9)).toEqual({ x: 100, y: 100 });
  expect(dragged({ ...base, zoom: 1 }, 0, 0.5).y).toBe(50);
});

it("saves an earned badge as the avatar, chosen in the tab or on the badge itself", async () => {
  openAvatarPicker("me", "Alex");
  find('[data-avatar-kind="badge"]').click();
  find("#avatarSaveBtn").click();
  expect(find(".avatar-status").textContent).toBe("Choose a badge first.");
  await vi.waitFor(() => expect(document.querySelectorAll("[data-badge]")).toHaveLength(2));
  find('[data-badge="mise"]').click();
  expect(find("#avatarPreview img").getAttribute("src")).toContain("cards.scryfall.io");
  find("#avatarSaveBtn").click();
  await vi.waitFor(() => expect(document.querySelector("#avatarOverlay")).toBeNull());
  expect(cloud.updateMyAvatar).toHaveBeenLastCalledWith({ ...base, kind: "badge", badge: "mise" });

  openAvatarPicker("me", "Alex", "toxic");
  find("#avatarSaveBtn").click();
  await vi.waitFor(() =>
    expect(cloud.updateMyAvatar).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: "badge", badge: "toxic", frame: "square" }),
    ),
  );
});
