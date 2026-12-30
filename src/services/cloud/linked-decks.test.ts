// Decks linked or imported from Archidekt/Moxfield, against the in-memory Firestore fake.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addLinkedDeck, fetchDeckByLink, refreshLinkedDeck } from "./linked-decks";
import { loadAllDecks, setDeckSecret } from "./decks";
import * as fb from "./testing/fake-firebase";

vi.mock("./firebase", () => import("./testing/fake-firebase"));

const { fake } = fb;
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

it("keeps a linked deck itself secret, and leaves no nameless deck behind (167)", async () => {
  fake.seed("users/u1/decks/linked-archidekt-123", {
    key: "My Deck",
    list: "1 Sol Ring",
    secret: false,
  });
  const { docId } = (await loadAllDecks())["My Deck"]!;
  await setDeckSecret("My Deck", true, docId);
  expect(fake.get("users/u1/decks/linked-archidekt-123")?.secret).toBe(true);
  expect(Object.keys(await loadAllDecks())).toEqual(["My Deck"]);
  // One deleted meanwhile is not brought back as an empty deck.
  await expect(setDeckSecret("Gone", false, "gone")).rejects.toThrow();
  expect(fake.get("users/u1/decks/gone")).toBeUndefined();
});

describe("linked decks", () => {
  it("stores the link and mirrors it into saved decks under a stable id", async () => {
    const fetchDeck = vi.fn(async () =>
      Response.json({
        platform: "archidekt",
        deckId: "123",
        url: "https://archidekt.com/decks/123",
        name: "My Deck",
        commander: "Atraxa",
        decklistText: "1 Atraxa\n1 Sol Ring",
        cardCount: 2,
      }),
    );
    vi.stubGlobal("fetch", fetchDeck);
    fake.seed("users/u1/decks/old", { key: "My Deck", deckName: "My Deck", secret: false });

    const result = await addLinkedDeck("https://archidekt.com/decks/123");

    expect(fetchDeck).toHaveBeenCalledWith(
      "https://spring-unit-49d9.anthony-ef7.workers.dev/?deckUrl=https%3A%2F%2Farchidekt.com%2Fdecks%2F123",
    );
    expect(result).toMatchObject({ ok: true, id: "archidekt-123", renamed: true });
    expect(fake.get("users/u1/linkedDecks/archidekt-123")).toMatchObject({
      name: "My Deck (2)",
      commander: "Atraxa",
      addedAt: NOW,
      syncedAt: NOW,
    });
    expect(fake.get("users/u1/decks/linked-archidekt-123")).toMatchObject({
      key: "My Deck (2)",
      list: "1 Atraxa\n1 Sol Ring",
      player: "Ann",
      secret: false,
    });
  });

  const stubDeck = (platform: string, commander: string, decklistText: string) =>
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          platform,
          deckId: "abc",
          url: `https://${platform}.com/decks/abc`,
          name: "My Deck",
          commander,
          decklistText,
          cardCount: decklistText.split("\n").length,
        }),
      ),
    );

  it.each([
    ["one commander", "Atraxa", "1 Atraxa\n1 Sol Ring\n98 Forest", 3],
    [
      "partners",
      "Tymna the Weaver / Thrasios, Triton Hero",
      "1 Tymna the Weaver\n1 Thrasios, Triton Hero\n1 Sol Ring\n98 Forest",
      4,
    ],
    [
      "a double-faced commander",
      "Esika, God of the Tree // The Prismatic Bridge",
      "1 Esika, God of the Tree // The Prismatic Bridge\n1 Sol Ring\n98 Forest",
      3,
    ],
    ["no commander", "", "1 Sol Ring\n98 Forest", 2],
  ])("puts Moxfield's separate commander in the list: %s", async (_, commander, list, count) => {
    stubDeck("moxfield", commander, "1 Sol Ring\n98 Forest");
    expect(await fetchDeckByLink("https://moxfield.com/decks/abc")).toMatchObject({
      ok: true,
      deck: { commander, decklistText: list, cardCount: count },
    });
  });

  it("does not add a commander the list already holds", async () => {
    stubDeck("archidekt", "Atraxa", "1 Sol Ring\n1 Atraxa");
    expect(await fetchDeckByLink("https://archidekt.com/decks/abc")).toMatchObject({
      deck: { decklistText: "1 Sol Ring\n1 Atraxa", cardCount: 2 },
    });
  });

  it("repairs a linked deck saved without its commander on re-sync", async () => {
    fake.seed("users/u1/decks/linked-moxfield-abc", { key: "My Deck", list: "99 Forest" });
    stubDeck("moxfield", "Atraxa", "99 Forest");
    await refreshLinkedDeck("moxfield-abc", "https://moxfield.com/decks/abc");
    for (const [path, field] of [
      ["users/u1/linkedDecks/moxfield-abc", "decklistText"],
      ["users/u1/decks/linked-moxfield-abc", "list"],
    ] as const)
      expect(fake.get(path)).toMatchObject({ [field]: "1 Atraxa\n99 Forest" });
  });
});
