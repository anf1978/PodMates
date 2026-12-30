// The repositories behind a game night: line-ups, gatherings and the Chronicles. The rest are in repositories.test.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addChronicleEntry, addChronicleFeedback, setChronicleWinner } from "./chronicles";
import { createGathering, loadOpenGatherings, setSeatDeck, watchGathering } from "./gatherings";
import { loadAllTableFormations, saveTableFormation } from "./table-formations";
import * as fb from "./testing/fake-firebase";

vi.mock("./firebase", () => import("./testing/fake-firebase"));

const { fake, SERVER_TIMESTAMP } = fb;
const NOW = 1_000;

beforeEach(() => {
  fake.reset();
  fake.signIn({ uid: "u1", displayName: "Ann", email: "ann@example.com" });
  vi.spyOn(Date, "now").mockReturnValue(NOW);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("table formations", () => {
  it("saves up to six seats under the escaped lineup name and maps them back by name", async () => {
    await saveTableFormation("p1", "Friday / Late", { seats: [1, 2, 3, 4, 5, 6, 7] });
    expect(fake.get("pods/p1/tableFormations/Friday%20%2F%20Late")).toEqual({
      name: "Friday / Late",
      seats: [1, 2, 3, 4, 5, 6],
      savedAt: NOW,
      savedBy: "Ann",
      updatedAt: SERVER_TIMESTAMP,
    });
    await expect(loadAllTableFormations("p1")).resolves.toEqual({
      "Friday / Late": { seats: [1, 2, 3, 4, 5, 6], savedAt: NOW, savedBy: "Ann" },
    });
    await expect(saveTableFormation("", "x", {})).rejects.toThrow("No pod selected");
  });
});

describe("gatherings", () => {
  it("creates the seat map in one write and edits one seat field at a time", async () => {
    const id = await createGathering("p1", "  ", {
      status: "proposed",
      place: " Shop ",
      seats: {
        1: { uid: "u2", displayName: "Bo", rsvp: "invited" },
        2: { uid: "g1", displayName: "Guest", guest: true },
        7: { uid: "u9" },
      },
    });
    const empty = { uid: null, displayName: null, deck: null };
    expect(fake.get(`pods/p1/gatherings/${id}`)).toEqual({
      title: "Untitled gathering",
      hostUid: "u1",
      status: "proposed",
      seats: {
        0: { uid: "u1", displayName: "Ann", deck: null, rsvp: "accepted" },
        1: { uid: "u2", displayName: "Bo", deck: null, rsvp: "invited" },
        2: { uid: "g1", displayName: "Guest", deck: null, rsvp: "accepted", guest: true },
        3: empty,
        4: empty,
        5: empty,
      },
      createdAt: NOW,
      updatedAt: SERVER_TIMESTAMP,
      place: "Shop",
    });

    await setSeatDeck("p1", id, 1, { list: "1 Sol Ring" } as never);
    expect(fake.writes.at(-1)).toEqual({
      op: "update",
      path: `pods/p1/gatherings/${id}`,
      data: { "seats.1.deck": { list: "1 Sol Ring" }, updatedAt: { __fake: "serverTimestamp" } },
    });
    expect(fake.get(`pods/p1/gatherings/${id}`)?.seats).toMatchObject({
      1: { uid: "u2", rsvp: "invited", deck: { list: "1 Sol Ring" } },
    });
  });

  it("finds open gatherings and delivers a missing gathering as null", async () => {
    fake.seed("pods/p1/gatherings/a", { status: "proposed" });
    fake.seed("pods/p1/gatherings/b", { status: "live" });
    fake.seed("pods/p1/gatherings/c", { status: "ended" });
    expect((await loadOpenGatherings("p1")).map((g) => g.id)).toEqual(["a", "b"]);
    const onData = vi.fn();
    watchGathering("p1", "missing", onData);
    expect(onData).toHaveBeenCalledWith(null, expect.objectContaining({ hasPendingWrites: false }));
  });
});

describe("chronicles", () => {
  it("logs an entry with capped lists and empty feedback", async () => {
    const id = await addChronicleEntry("p1", {
      date: "Fri",
      notes: "Close game",
      decks: [1, 2, 3, 4, 5, 6, 7],
      participants: ["u1"],
    });
    expect(fake.get(`pods/p1/chronicles/${id}`)).toEqual({
      date: "Fri",
      notes: "Close game",
      decks: [1, 2, 3, 4, 5, 6],
      createdAt: NOW,
      loggedBy: "Ann",
      gatheringId: null,
      gatheringTitle: null,
      participants: ["u1"],
      feedbackResponses: [],
    });
    await addChronicleFeedback("p1", id, { fun: 5, accuracy: 4, bestMoment: "Combo" });
    expect(fake.get(`pods/p1/chronicles/${id}`)?.feedbackResponses).toEqual([
      { uid: "u1", displayName: "Ann", fun: 5, accuracy: 4, bestMoment: "Combo", submittedAt: NOW },
    ]);
  });

  it("keeps a Table mode game's length, unless the clock was left running", async () => {
    const id = await addChronicleEntry("p1", { winnerDeck: 0, length: { turns: 9, minutes: 62 } });
    expect(fake.get(`pods/p1/chronicles/${id}`)).toMatchObject({ gameTurns: 9, gameMinutes: 62 });
    const long = await addChronicleEntry("p1", { length: { turns: 9, minutes: 900 } });
    expect(fake.get(`pods/p1/chronicles/${long}`)).not.toHaveProperty("gameMinutes");
  });

  it("records, changes and clears the winner without touching the rest of the entry", async () => {
    const id = await addChronicleEntry("p1", { notes: "Close game", decks: [1, 2] });
    const entry = () => fake.get(`pods/p1/chronicles/${id}`);
    await setChronicleWinner("p1", id, 1);
    expect(entry()).toMatchObject({ winnerDeck: 1, notes: "Close game", decks: [1, 2] });
    await setChronicleWinner("p1", id, -1);
    expect(entry()?.winnerDeck).toBe(-1);
    await setChronicleWinner("p1", id, null);
    expect(entry()?.winnerDeck).toBeNull();
    for (const bad of [-2, 1.5, 6, NaN])
      await expect(setChronicleWinner("p1", id, bad)).rejects.toThrow("isn't one of");
    await expect(setChronicleWinner("p1", "gone", 0)).rejects.toThrow("no longer exists");
  });

  it("explains feedback for a deleted entry", async () => {
    await expect(addChronicleFeedback("p1", "gone", { fun: 1 })).rejects.toThrow(
      "This battle's Chronicle entry was deleted, so it can't be rated.",
    );
  });
});
