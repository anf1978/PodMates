import { expect, it } from "vitest";
import type { PodMember } from "../../services/cloud/types";
import { badgeItems } from "./badges";
import type { Pod } from "./state";

const pod = (id: string) => ({ id, name: id }) as Pod;
const member = (uid: string, extra: object): PodMember =>
  ({ uid, displayName: uid, displayLabel: uid, ...extra }) as PodMember;
const found = (ids: string[], at: number) =>
  Object.fromEntries(ids.map((id) => [id, { at: 1, found: at }]));

it("announces badges found together in one line, and a player met in two pods once", () => {
  const ben = member("Ben", { badges: found(["mise", "dungeon", "regular", "emcee"], 50) });
  const me = member("me", {
    badges: { ...found(["mise"], 60), ...found(["regular"], 70) },
    awards: { comeback: { at: 80, by: "Ben", byName: "Ben", note: "From 1 life" } },
  });
  const items = badgeItems("me", [
    { pod: pod("p1"), members: [me, ben] },
    { pod: pod("p2"), members: [{ ...me, awards: undefined }, ben] },
  ]);
  expect(items.map(({ type, subject, createdAt }) => [type, subject, createdAt])).toEqual([
    ["myBadge", "Ben gave you a badge: Comeback — “From 1 life”", 80],
    ["myBadge", "You earned a badge: Mise!", 60],
    ["myBadge", "You earned a badge: Regular", 70],
    ["podBadge", "Ben earned 4 badges: Mise!, Into the dungeon, Regular and 1 more", 50],
  ]);
});

it("says nothing about the badges I gave", () => {
  const ben = member("Ben", { awards: { villain: { at: 1, by: "me", byName: "me", note: "" } } });
  expect(badgeItems("me", [{ pod: pod("p"), members: [ben] }])).toEqual([]);
});
