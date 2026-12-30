// The whole check against the in-memory Firestore: what is read, saved and copied to the pods.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { buildLookupIndexes } from "../cards/lookup";
import type { CardRecord } from "../cards/tuple";
import { createEngineContext } from "../engine";
import { checkMyBadges, loadMyBadges } from "./badges";
import * as cardData from "./card-data";
import { giveAward, takeBackAward } from "./cloud/badges";
import { createPod } from "./cloud/pods";
import { loadPodMembers } from "./cloud/members";
import * as fb from "./cloud/testing/fake-firebase";
import { on } from "./events";

vi.mock("./cloud/firebase", () => import("./cloud/testing/fake-firebase"));

const { fake } = fb;
let earned: string[][];
let off: () => void;

beforeEach(() => {
  fake.reset();
  fake.signIn({ uid: "u1", displayName: "Ann", email: "ann@example.com" });
  earned = [];
  off = on("badges:earned", ({ names }) => earned.push(names));
});
afterEach(() => {
  off();
  vi.restoreAllMocks();
});

const battle = (at: number, winnerDeck: number) => ({
  createdAt: at,
  winnerDeck,
  decks: [
    { uid: "u1", player: "Ann", commander: "Krenko", spark: 5 },
    { uid: "u2", player: "Ben", commander: "Atraxa", spark: 8 },
  ],
  feedbackResponses: [],
});

it("counts battles across all pods, saves new badges once and copies them to every pod", async () => {
  const pods = [await createPod("Friday"), await createPod("Sunday")];
  fake.seed(`pods/${pods[0]!.podId}/chronicles/a`, battle(100, 0));
  fake.seed(`pods/${pods[0]!.podId}/chronicles/b`, battle(200, 0));
  fake.seed(`pods/${pods[1]!.podId}/chronicles/c`, battle(300, 0));
  fake.seed(`pods/${pods[1]!.podId}/gatherings/g`, {
    hostUid: "u1",
    status: "ended",
    createdAt: 50,
  });
  const mine = await checkMyBadges();
  expect([...mine!.held.keys()].sort()).toEqual(
    [
      "dungeon",
      "mise",
      "hat-trick",
      "underdog",
      "giant-slayer",
      "one-more",
      "one-of-us",
      "emcee",
    ].sort(),
  );
  expect(mine!.held.get("hat-trick")![0]!.at).toBe(300);
  expect(mine!.progress.regular?.have).toBe(3);
  expect(earned).toHaveLength(1);
  for (const { podId } of pods)
    expect(Object.keys((await loadPodMembers(podId))[0]!.badges!)).toHaveLength(8);

  // Clearing Chronicles takes nothing away, and nothing is announced or saved twice.
  await fb.deleteDoc(fb.doc(fb.db, "pods", pods[0]!.podId, "chronicles", "a"));
  const before = fake.writes.filter((write) => !write.path.endsWith("users/u1")).length;
  const again = await checkMyBadges();
  expect(again!.held.has("hat-trick")).toBe(true);
  expect(earned).toHaveLength(1);
  expect(fake.writes.filter((write) => !write.path.endsWith("users/u1")).length).toBe(before);

  // A pod joined later brings the badges along.
  const later = await createPod("Monday");
  expect(Object.keys((await loadPodMembers(later.podId))[0]!.badges!)).toHaveLength(8);
});

it("still finds the other badges when one kind of record can't be read", async () => {
  await createPod("Friday");
  vi.spyOn(console, "error").mockImplementation(() => {});
  fake.seed("users/u1/decks/d", { key: "K", list: "1 Sol Ring", commander: "C", secret: false });
  vi.spyOn(fb, "getCountFromServer").mockRejectedValue(new Error("offline"));
  const mine = await checkMyBadges();
  expect([...mine!.held.keys()].sort()).toEqual(["first-brew", "one-of-us"]);
  expect(mine!.progress.tinkerer).toBeUndefined();
});

it("earns nothing from secret decks", async () => {
  fake.seed("users/u1/decks/d", { key: "K", list: "1 Sol Ring", commander: "C", secret: true });
  expect((await checkMyBadges())!.held.size).toBe(0);
});

it("finds the deck badges although one saved deck has no card list (167)", async () => {
  const cards = [
    { n: "Atog", t: "Legendary Creature", ci: "WUB" },
    { n: "Btog", t: "Legendary Creature", ci: "RG" },
  ].map((card) => ({ o: "", c: "", m: 2, p: "", r: "", ...card }) as CardRecord);
  vi.spyOn(cardData, "isDbReady").mockReturnValue(true);
  vi.spyOn(cardData, "lookupIndexes").mockReturnValue(buildLookupIndexes(cards));
  vi.spyOn(cardData, "pageContext").mockReturnValue(
    createEngineContext({ cards, spellbook: null, winRates: [] }),
  );
  vi.spyOn(console, "error").mockImplementation(() => {});
  const deck = (name: string) => ({ key: name, list: `1 ${name}`, commander: name, secret: false });
  fake.seed("users/u1/decks/a", deck("Atog"));
  fake.seed("users/u1/decks/broken", { key: "Broken", secret: false });
  fake.seed("users/u1/decks/left-over", { secret: false });
  fake.seed("users/u1/decks/b", deck("Btog"));
  const mine = await checkMyBadges();
  expect(mine!.progress["full-spectrum"]?.have).toBe(5);
  expect(mine!.held.has("full-spectrum")).toBe(true);
  expect(mine!.progress.collector?.have).toBe(3);
});

it("lets a Steward give a podmate a badge and take it back, but not give themselves one", async () => {
  const { podId } = await createPod("Friday");
  fake.seed(`pods/${podId}/members/u2`, {
    displayName: "Ben",
    role: "member",
    joinedAt: 2,
    badges: { mise: { at: 1, found: 1 } },
  });
  await expect(giveAward(podId, "u1", "comeback", "")).rejects.toThrow("Another Steward");
  await giveAward(podId, "u2", "snack-hero", "  Brownies ");
  await giveAward(podId, "u2", "comeback", "");
  const ben = async () => (await loadPodMembers(podId)).find((member) => member.uid === "u2")!;
  expect(await ben()).toMatchObject({
    displayName: "Ben",
    badges: { mise: { at: 1 } },
    awards: { "snack-hero": { by: "u1", byName: "Ann", note: "Brownies" } },
  });
  await takeBackAward(podId, "u2", "snack-hero");
  expect(Object.keys((await ben()).awards!)).toEqual(["comeback"]);

  fake.signIn({ uid: "u2", displayName: "Ben", email: "ben@example.com" });
  await fb.setDoc(fb.doc(fb.db, "pods", podId), { memberIds: ["u1", "u2"] }, { merge: true });
  expect((await loadMyBadges()).get("comeback")![0]).toMatchObject({
    byName: "Ann",
    pod: "Friday",
  });
});
