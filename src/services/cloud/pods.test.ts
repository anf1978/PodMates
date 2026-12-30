// Leadership follows membership: the Firestore rules grant powers by `coLeaderIds` alone (168).
import { beforeEach, expect, it, vi } from "vitest";
import { joinPodByInviteCode, leavePod, removePodMember } from "./pods";
import * as fb from "./testing/fake-firebase";

vi.mock("./firebase", () => import("./testing/fake-firebase"));
const { fake } = fb;

beforeEach(() => {
  fake.reset();
  fake.signIn({ uid: "u1", displayName: "Ann" });
});

it("ends a co-leader's powers when they leave or are removed", async () => {
  fake.seed("pods/p1", {
    leaderId: "u9",
    coLeaderIds: ["u1", "u2"],
    memberIds: ["u9", "u1", "u2"],
  });
  await removePodMember("p1", "u2");
  expect(fake.get("pods/p1")).toMatchObject({ coLeaderIds: ["u1"], memberIds: ["u9", "u1"] });
  await leavePod("p1");
  expect(fake.get("pods/p1")).toMatchObject({ coLeaderIds: [], memberIds: ["u9"] });
});

it("brings a former co-leader back as an ordinary member", async () => {
  fake.seed("pods/p1", {
    name: "One",
    inviteCode: "ABCDEFGH",
    leaderId: "u9",
    coLeaderIds: ["u1"],
    memberIds: ["u9"],
  });
  await joinPodByInviteCode("ABCDEFGH");
  expect(fake.get("pods/p1")).toMatchObject({ coLeaderIds: [], memberIds: ["u9", "u1"] });
  expect(fake.get("pods/p1/members/u1")?.role).toBe("member");
});
