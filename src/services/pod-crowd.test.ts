import { beforeEach, expect, it, vi } from "vitest";

const cloud = vi.hoisted(() => ({
  loadPodMembers: vi.fn(),
  loadRecentChronicles: vi.fn(),
  reportError: vi.fn(),
}));
vi.mock("./cloud/members", () => cloud);
vi.mock("./cloud/chronicles", () => cloud);
vi.mock("./report-error", () => cloud);
vi.mock("./saved-decks", () => ({
  loadSavedDecks: () => ({ mine: { commander: "Mine", savedAt: 5 } }),
  podmateSavedDecks: () => ({
    a: { commander: "Bo's", ownerUid: "bo", savedAt: 9 },
    b: { commander: "Stranger's", ownerUid: "zed", savedAt: 10 },
  }),
}));
import { podCrowd } from "./pod-crowd";

beforeEach(() => {
  vi.resetAllMocks();
  cloud.loadPodMembers.mockResolvedValue([
    { uid: "me", displayName: "Me" },
    { uid: "bo", displayName: "Bo", displayLabel: "Bo (1)" },
  ]);
  cloud.loadRecentChronicles.mockResolvedValue([
    { decks: [{ commander: "Krenko" }, { commander: "Tymna / Thrasios" }] },
    { decks: [{ commander: "Tymna / Kraum" }, null, { commander: 7 }] },
  ]);
});

it("puts the most played commanders first, then the pod's newest decks, and reads a pod once", async () => {
  const pod = { id: "one", memberIds: ["me", "bo"] };
  expect(await podCrowd(pod)).toEqual({
    members: [
      { uid: "me", name: "Me" },
      { uid: "bo", name: "Bo (1)" },
    ],
    commanders: ["Tymna", "Krenko", "Bo's"],
  });
  await podCrowd({ ...pod, memberIds: ["bo", "me"] });
  expect(cloud.loadRecentChronicles).toHaveBeenCalledOnce();
  await podCrowd({ ...pod, memberIds: ["me"] });
  expect(cloud.loadRecentChronicles).toHaveBeenCalledTimes(2);
});

it("uses saved decks before the first battle, leaving out players from other pods", async () => {
  cloud.loadRecentChronicles.mockResolvedValue([]);
  expect((await podCrowd({ id: "new", memberIds: [] }))!.commanders).toEqual(["Bo's", "Mine"]);
});

it("reports a pod it can't read, and tries again next time", async () => {
  cloud.loadPodMembers.mockRejectedValueOnce(new Error("Offline"));
  const pod = { id: "down", memberIds: [] };
  expect(await podCrowd(pod)).toBeNull();
  expect(cloud.reportError).toHaveBeenCalledOnce();
  expect(await podCrowd(pod)).not.toBeNull();
});
