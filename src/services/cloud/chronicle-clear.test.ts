// Clear Chronicles needs two Stewards (091): request, approve, decline and expiry against the fake Firestore.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  approveChronicleClear,
  CLEAR_REQUEST_TTL_MS,
  cancelChronicleClear,
  liveClearRequest,
  requestChronicleClear,
} from "./chronicle-clear";
import * as fb from "./testing/fake-firebase";

vi.mock("./firebase", () => import("./testing/fake-firebase"));

const { fake } = fb;
const NOW = 1_000_000_000;

beforeEach(() => {
  fake.reset();
  fake.signIn({ uid: "u1", displayName: "Ann", email: "ann@example.com" });
  vi.spyOn(Date, "now").mockReturnValue(NOW);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("two-Steward Clear Chronicles", () => {
  it("drops a request whose Steward stepped down", () => {
    const request = { byUid: "u2", byName: "Bo", at: NOW };
    expect(
      liveClearRequest(
        { leaderId: "u1", coLeaderIds: ["u2"], chronicleClearRequest: request },
        NOW,
      ),
    ).toEqual(request);
    expect(
      liveClearRequest({ leaderId: "u1", coLeaderIds: [], chronicleClearRequest: request }, NOW),
    ).toBeNull();
  });

  it("clears all Chronicles only when a second Steward agrees", async () => {
    fake.seed("pods/p1/chronicles/c1", { createdAt: 1 });
    fake.seed("pods/p1", { leaderId: "u2", coLeaderIds: [] });
    await expect(requestChronicleClear("p1")).rejects.toThrow(
      "Only the pod's Stewards can clear all Chronicles.",
    );
    fake.seed("pods/p1", { leaderId: "u1", coLeaderIds: [] });
    await expect(requestChronicleClear("p1")).rejects.toThrow("needs a second Steward");
    fake.seed("pods/p1", { leaderId: "u1", coLeaderIds: ["u2"] });
    await expect(approveChronicleClear("p1")).rejects.toThrow("no open request");
    await requestChronicleClear("p1");
    expect(fake.get("pods/p1")?.chronicleClearRequest).toEqual({
      byUid: "u1",
      byName: "Ann",
      at: NOW,
    });
    // The asker cannot agree to their own request; nothing is deleted.
    await expect(approveChronicleClear("p1")).rejects.toThrow("Another Steward has to agree");
    expect(fake.get("pods/p1/chronicles/c1")).toBeDefined();
    fake.signIn({ uid: "u2", displayName: "Bo", email: "bo@example.com" });
    await approveChronicleClear("p1");
    expect(fake.get("pods/p1/chronicles/c1")).toBeUndefined();
    expect(fake.get("pods/p1")?.chronicleClearRequest).toBeUndefined();
  });

  it("lets any Steward decline, and ignores an expired request", async () => {
    fake.seed("pods/p1/chronicles/c1", { createdAt: 1 });
    fake.seed("pods/p1", {
      leaderId: "u1",
      coLeaderIds: ["u2"],
      chronicleClearRequest: { byUid: "u2", byName: "Bo", at: NOW - CLEAR_REQUEST_TTL_MS - 1 },
    });
    await expect(approveChronicleClear("p1")).rejects.toThrow("no open request");
    fake.seed("pods/p1", {
      leaderId: "u1",
      coLeaderIds: ["u2"],
      chronicleClearRequest: { byUid: "u2", byName: "Bo", at: NOW },
    });
    await cancelChronicleClear("p1");
    expect(fake.get("pods/p1")?.chronicleClearRequest).toBeUndefined();
    expect(fake.get("pods/p1/chronicles/c1")).toBeDefined();
  });
});
