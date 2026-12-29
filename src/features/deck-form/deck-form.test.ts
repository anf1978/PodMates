// @vitest-environment happy-dom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { closeAllModals } from "../../ui/modal";
import {
  chartedDeck,
  fillDeckForm,
  setChartedDeck,
  setImportedDeckUrl,
  setSampleInForm,
} from "../../services/deck-form";
import { fetchDeckByLink } from "../../services/cloud/linked-decks";
import { emit } from "../../services/events";
import { mount } from "./index";
import { isLink } from "./link";
import { showReading } from "./steps";

vi.mock("../../services/cloud/linked-decks", () => ({ fetchDeckByLink: vi.fn() }));

// The real form, so these tests also notice an id going missing.
const source = readFileSync("index.html", "utf8");
const page = new DOMParser().parseFromString(
  source.slice(
    source.indexOf('<div class="panel" id="deckPanel"'),
    source.indexOf('<div id="podMode"'),
  ),
  "text/html",
);
const list = () => document.querySelector<HTMLTextAreaElement>("#decklistInput")!;
const clear = () => document.getElementById("clearBtn")!.click();
const dialog = () => document.getElementById("tadOverlay");

beforeAll(() => {
  document.body.append(page.getElementById("deckPanel")!);
  document.body.append(Object.assign(document.createElement("div"), { id: "resultsSection" }));
  mount();
});
beforeEach(() => {
  setImportedDeckUrl(null);
  fillDeckForm({ decklist: "", commander: "", player: "", name: "" });
});
afterEach(() => closeAllModals());

describe("Clear", () => {
  it("clears an empty form, a saved deck or an untouched precon at once", () => {
    clear();
    expect(dialog()).toBeNull();
    fillDeckForm({ decklist: "1 Sol Ring" });
    setChartedDeck({ uid: "u", id: "d", name: "Saved" });
    clear();
    expect(dialog()).toBeNull();
    expect(list().value).toBe("");
    fillDeckForm({ decklist: "1 Sol Ring" });
    setSampleInForm(true);
    clear();
    expect(dialog()).toBeNull();
    expect(list().value).toBe("");
  });

  it("asks before throwing away an unsaved deck, and Keep it keeps it", () => {
    fillDeckForm({ decklist: "1 Sol Ring", commander: "Atraxa" });
    clear();
    expect(dialog()?.textContent).toContain("This deck hasn't been saved. Clear it anyway?");
    document.getElementById("actionConfirmCancelBtn")!.click();
    expect(dialog()).toBeNull();
    expect(list().value).toBe("1 Sol Ring");
    clear();
    document.getElementById("actionConfirmOkBtn")!.click();
    expect(list().value).toBe("");
    expect(chartedDeck()).toBeNull();
  });

  it("treats an edited saved deck or precon as unsaved", () => {
    fillDeckForm({ decklist: "1 Sol Ring" });
    setChartedDeck({ uid: "u", id: "d", name: "Saved" });
    list().value = "1 Sol Ring\n1 Opt";
    list().dispatchEvent(new Event("input"));
    clear();
    expect(dialog()).not.toBeNull();
    closeAllModals();
    fillDeckForm({ decklist: "1 Sol Ring" });
    setSampleInForm(true);
    list().dispatchEvent(new Event("input"));
    clear();
    expect(dialog()).not.toBeNull();
  });
});

const step = () => document.getElementById("deckPanel")!.dataset.step;
const text = (id: string) => document.getElementById(id)!.textContent;
const input = (id: string) => document.querySelector<HTMLInputElement>(`#${id}`)!;
const LIST = Array.from({ length: 12 }, (_, i) => `1 Card ${i}`).join("\n");

/** What a browser does: the paste event, then the new text and its input event. */
async function paste(value: string, over = true): Promise<void> {
  if (over) list().select();
  else list().setSelectionRange(0, 0);
  list().dispatchEvent(new Event("paste"));
  list().value = value;
  list().dispatchEvent(new Event("input", { bubbles: true }));
  await new Promise((done) => setTimeout(done, 5));
}

describe("the steps", () => {
  it("closes the box after a pasted list, keeps it open while typing, and starts again", async () => {
    expect(step()).toBe("start");
    list().value = "1 Sol Ring";
    list().dispatchEvent(new Event("input"));
    expect(step()).toBe("edit");
    await paste(LIST);
    expect(step()).toBe("ready");
    document.getElementById("editListBtn")!.click();
    expect(step()).toBe("edit");
    emit("chart:done", undefined as never);
    expect(step()).toBe("ready");
    clear();
    document.getElementById("actionConfirmOkBtn")!.click();
    expect(step()).toBe("start");
  });

  it("forgets the last deck's commander, name and player when a new list replaces it, not when cards are added", async () => {
    const old = { decklist: LIST, commander: "Atraxa", player: "Al", name: "Old" };
    fillDeckForm(old);
    await paste(`1 Opt\n${LIST}`, false);
    expect(input("commanderInput").value).toBe("Atraxa");
    await paste(LIST);
    expect(["commanderInput", "playerInput", "deckNameInput"].map((id) => input(id).value)).toEqual(
      ["", "", ""],
    );
  });

  it("says who leads the deck and how it knows, and Change opens the field", () => {
    fillDeckForm({ decklist: LIST });
    const reading = { copies: 100, lands: 0, curve: [] };
    showReading({ ...reading, commanders: [{ n: "Kinnan" }] as never, source: "guess" });
    expect(text("commanderHow")).toContain("best guess");
    expect(text("commanderShown")).toBe("Kinnan");
    expect(text("deckNameShown")).toBe("Kinnan");
    document.getElementById("craftDeckBtn")!.click();
    expect(input("commanderInput").value).toBe("Kinnan");
    input("commanderInput").value = "";
    showReading({ ...reading, commanders: [], source: null });
    expect(text("commanderShown")).toBe("Not found in your list");
    expect(text("commanderChangeBtn")).toBe("Add");
    document.getElementById("commanderChangeBtn")!.click();
    expect(document.getElementById("commanderRow")!.hidden).toBe(false);
    expect(document.getElementById("commanderLine")!.hidden).toBe(true);
    expect(document.activeElement).toBe(input("commanderInput"));
  });
});

describe("a deck link in the box", () => {
  const url = "https://moxfield.com/decks/abc";
  const deck = {
    platform: "moxfield",
    deckId: "abc",
    url,
    name: "Elves",
    commander: "Marwyn, the Nurturer",
    decklistText: "1 Marwyn, the Nurturer\n1 Sol Ring\n98 Forest",
    cardCount: 3,
  };

  it("tells links from cards", () => {
    expect([url, "archidekt.com/decks/1/x", " www.moxfield.com/decks/a "].every(isLink)).toBe(true);
    expect(["1 Sol Ring", "Fire // Ice", "Mr. Orfeo, the Boulder", "", LIST].some(isLink)).toBe(
      false,
    );
  });

  it("becomes the deck it points to, counting every copy", async () => {
    vi.mocked(fetchDeckByLink).mockResolvedValue({ ok: true, deck });
    await paste(url);
    await vi.waitFor(() => expect(text("deckLinkStatus")).toBe("Loaded “Elves”: 100 cards."));
    expect(list().value).toBe(deck.decklistText);
    expect(input("commanderInput").value).toBe("Marwyn, the Nurturer");
    expect(step()).toBe("ready");
    expect(document.getElementById("deckLinkSyncOption")!.hidden).toBe(false);
  });

  it("keeps the link and says why when it can't be read", async () => {
    vi.mocked(fetchDeckByLink).mockResolvedValue({ ok: false, error: "That deck is private." });
    await paste(url);
    await vi.waitFor(() => expect(text("deckLinkStatus")).toBe("That deck is private."));
    expect(list().value).toBe(url);
    expect(step()).toBe("start");
  });

  it("does not overwrite what was typed while it was fetching", async () => {
    let answer!: (value: { ok: true; deck: typeof deck }) => void;
    vi.mocked(fetchDeckByLink).mockReturnValue(new Promise((done) => (answer = done)));
    await paste(url);
    list().value = "1 Opt";
    answer({ ok: true, deck });
    await new Promise((done) => setTimeout(done, 5));
    expect(list().value).toBe("1 Opt");
  });
});
