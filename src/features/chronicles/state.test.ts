// The "Battles to rate" list and the winner's line: pure readings of Chronicles entries.
import { describe, expect, it } from "vitest";
import { pendingSurveys, surveyDeckFor, winnerLabel, type Chronicle } from "./state";

function entry(overrides: Partial<Chronicle> = {}): Chronicle {
  return {
    id: "battle",
    date: "11/11/2026, 8:00 PM",
    createdAt: 1,
    notes: "A close finish.",
    loggedBy: "Alex",
    gatheringId: "gathering",
    gatheringTitle: "Wednesday",
    decks: [{ commander: "Atraxa", player: "Alex", spark: "6.3" }],
    participants: ["me"],
    feedbackResponses: [],
    ...overrides,
  };
}

describe("battles to rate", () => {
  const now = 40 * 86400000;
  it("lists battles the player played and has not rated or skipped, within thirty days, newest first", () => {
    const entries = [
      entry({ id: "rated", createdAt: now - 5, feedbackResponses: [{ uid: "me" } as never] }),
      entry({ id: "older", createdAt: now - 10 }),
      entry({ id: "newer", createdAt: now - 1 }),
      entry({ id: "not-mine", participants: ["other"] }),
      entry({ id: "skipped", createdAt: now - 2 }),
      entry({ id: "stale", createdAt: now - 31 * 86400000 }),
    ];
    expect(pendingSurveys(entries, "me", new Set(["skipped"]), now).map((e) => e.id)).toEqual([
      "newer",
      "older",
    ]);
    expect(pendingSurveys(entries, null, new Set(), now)).toEqual([]);
  });

  it("finds the player's own saved deck in a logged battle for the Spark question", () => {
    const battle = entry({
      decks: [
        { commander: "Atraxa", spark: "6.3", deckRef: { uid: "other", id: "x" } },
        { commander: "Yuriko", spark: "7.1", uid: "me", deckRef: { uid: "me", id: "d1" } },
      ],
    });
    expect(surveyDeckFor(battle, "me")).toEqual({
      ref: { uid: "me", id: "d1" },
      name: "Yuriko",
      spark: 7.1,
    });
    expect(surveyDeckFor(entry(), "me")).toBeNull();
  });
});

it("names the winner, a draw, or nothing when the result is missing or points nowhere", () => {
  expect(winnerLabel(entry({ winnerDeck: 0 }))).toBe("Won by Atraxa (Alex)");
  expect(winnerLabel(entry({ winnerDeck: -1 }))).toBe("A draw");
  for (const winnerDeck of [undefined, null, 4])
    expect(winnerLabel(entry({ winnerDeck }))).toBeNull();
});
