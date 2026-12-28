import { expect, it } from "vitest";
import { battleStats, monthRecap, podStandings, type Battle } from "./battles.ts";

const member = (uid: string, name: string, nameClash = false) => ({
  uid,
  displayName: name,
  displayLabel: name,
  nameClash,
});
const members = [member("a", "Alex"), member("s", "Sam")];
const NOW = new Date(2026, 11, 15).getTime();
const seat = (uid: string | null, player: string, commander: string) => ({
  uid,
  player,
  commander,
});

const battle = (over: Partial<Battle> = {}): Battle => ({
  createdAt: NOW - 1000,
  decks: [seat("a", "Old Alex", "Atraxa"), seat("s", "Sam", "Yuriko")],
  feedbackResponses: [],
  ...over,
});

it("counts wins only over battles whose result was recorded", () => {
  const stats = battleStats(
    [
      battle({ winnerDeck: 0 }),
      battle({ winnerDeck: 0 }),
      battle({ winnerDeck: 1 }),
      battle({ winnerDeck: -1 }),
      battle(),
      battle({ winnerDeck: null }),
    ],
    members,
    NOW,
  );
  expect(stats).toMatchObject({ total: 6, decided: 4 });
  expect(podStandings(stats)).toEqual([
    { key: "a", name: "Alex", played: 6, decided: 4, wins: 2 },
    { key: "s", name: "Sam", played: 6, decided: 4, wins: 1 },
  ]);
  expect(stats.commanders[0]).toMatchObject({ name: "Atraxa", played: 6, wins: 2 });
  expect(stats.rivalries).toEqual([
    { a: "a", b: "s", aName: "Alex", bName: "Sam", battles: 6, aWins: 2, bWins: 1 },
  ]);
});

it("matches older name-only entries to a member only when the name is unambiguous", () => {
  const old = battle({ decks: [seat(null, "Alex", "Atraxa"), seat(null, "Guest", "Krenko")] });
  expect(battleStats([old], members, NOW).players.map((row) => row.key)).toEqual([
    "a",
    "name:Guest",
  ]);
  const clash = battleStats([old], [member("a", "Alex", true), member("b", "Alex", true)], NOW);
  expect(clash.players.map((row) => row.key)).toEqual(["name:Alex", "name:Guest"]);
});

it("survives malformed entries", () => {
  const stats = battleStats(
    [{ decks: [null, "x", {}] } as unknown as Battle, { decks: undefined } as unknown as Battle],
    members,
    NOW,
  );
  expect(stats).toMatchObject({ total: 2, players: [], commanders: [], fun: null });
});

it("averages fun, ranks the best nights and keeps the newest moments first", () => {
  const rated = (fun: number | null, bestMoment: string, createdAt: number) =>
    battle({
      createdAt,
      feedbackResponses: [
        { uid: "a", displayName: "Alex", fun, accuracy: null, bestMoment, submittedAt: 0 },
      ],
    });
  const stats = battleStats(
    [rated(3, "Older", NOW - 9000), rated(5, "Newer", NOW - 10), rated(null, " ", NOW - 5)],
    members,
    NOW,
  );
  expect(stats.fun).toBe(4);
  expect(stats.bestBattles.map((b) => b.fun)).toEqual([5, 3]);
  expect(stats.moments.map((m) => m.text)).toEqual(["Newer", "Older"]);
});

it("groups by calendar month across a year end, and recaps one month", () => {
  const january = new Date(2027, 0, 10).getTime();
  const entries = [battle({ createdAt: new Date(2026, 11, 31).getTime(), winnerDeck: 1 })];
  const { months } = battleStats(entries, members, january);
  expect(months.map((month) => month.count)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0]);
  const saved = [new Date(2026, 11, 2).getTime(), new Date(2027, 0, 2).getTime()];
  expect(monthRecap(entries, members, saved, january, 0)).toMatchObject({
    label: "January 2027",
    stats: { total: 0 },
    decksSaved: 1,
  });
  expect(monthRecap(entries, members, saved, january, 1)).toMatchObject({
    label: "December 2026",
    stats: { total: 1 },
    decksSaved: 1,
  });
});
