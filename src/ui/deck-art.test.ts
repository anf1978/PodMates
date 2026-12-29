// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AVATAR_FRAMES } from "./avatar-model";
import { setAvatarArtSource } from "./avatar";
import {
  artCredits,
  commanderNames,
  deckArt,
  deckFace,
  deckVars,
  setDeckArtSource,
} from "./deck-art";
import { html, render } from "./html";

let seen: ((entries: { isIntersecting: boolean; target: Element }[]) => void) | undefined;
const watched = new Set<Element>();
beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: typeof seen) {
        seen = callback;
      }
      observe = (el: Element) => watched.add(el);
      unobserve = (el: Element) => watched.delete(el);
      disconnect = () => {};
    },
  );
  setDeckArtSource({
    identity: (card) => ({ Krenko: "R", Tymna: "WB", Thrasios: "UG", Karn: "" })[card],
    credit: (cards) => `Art of ${cards.join(", ")}`,
  });
});
afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});
/** A fresh container: lit keeps its own markers in the one it renders into. */
const page = () => document.body.appendChild(document.createElement("div"));
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

it("splits partners but not the two faces of one card", () => {
  expect(commanderNames("Tymna / Thrasios")).toEqual(["Tymna", "Thrasios"]);
  expect(commanderNames("Esika // The Prismatic Bridge")).toEqual([
    "Esika // The Prismatic Bridge",
  ]);
  expect(commanderNames("")).toEqual([]);
});

it("frames a deck in all its commanders' colours, and in none while they are unknown", () => {
  expect(deckVars("Krenko")["--deck-gradient"]).toContain("#f5667b");
  expect(deckVars("Tymna / Thrasios")["--deck-gradient"]!.match(/#/g)).toHaveLength(4);
  expect(deckVars("Karn")).toHaveProperty("--deck-1");
  expect(deckVars("Nobody")).toEqual({});
});

it("asks for a picture only on screen, and drops an answer for a card it no longer shows", async () => {
  const waiting = new Map<string, (url: string) => void>();
  const ask = vi.fn(
    (card: string) => new Promise<string>((resolve) => void waiting.set(card, resolve)),
  );
  setAvatarArtSource(ask);
  const host = page();
  const show = (card: string) => render(html`${deckArt(card)}${artCredits()}`, host);
  show("Krenko");
  const el = document.querySelector("pm-art")!;
  expect(ask).not.toHaveBeenCalled();
  seen!([{ isIntersecting: false, target: el }]);
  expect(ask).not.toHaveBeenCalled();
  seen!([{ isIntersecting: true, target: el }]);
  show("Tymna / Thrasios");
  seen!([{ isIntersecting: true, target: el }]);
  waiting.get("Krenko")!("https://art.example/krenko");
  await settle();
  expect(el.querySelector("img")).toBeNull();
  waiting.get("Tymna")!("https://art.example/tymna");
  await settle();
  expect(el.querySelector("img")!.getAttribute("src")).toBe("https://art.example/tymna");

  const credits = document.querySelector("details")!;
  credits.open = true;
  credits.dispatchEvent(new Event("toggle"));
  expect(credits.textContent).toContain("Art of Tymna");
});

it("writes a tile's names as text", () => {
  render(deckFace("<b>x</b>", html`<b>${"<i>Deck</i>"}</b>`, { uid: "u", name: "Al" }), page());
  expect(document.querySelector(".deck-text b")!.textContent).toBe("<i>Deck</i>");
  expect(document.querySelector(".deck-face i, .deck-pips")).toBeNull();
  expect(document.querySelector("pm-avatar")!.getAttribute("uid")).toBe("u");
});

it("keeps every avatar frame inside its square, with its own id", () => {
  expect(new Set(AVATAR_FRAMES.map((frame) => frame.id)).size).toBe(AVATAR_FRAMES.length);
  for (const { id, points } of AVATAR_FRAMES)
    for (const at of points.flat()) {
      expect(at, id).toBeGreaterThanOrEqual(0);
      expect(at, id).toBeLessThanOrEqual(100);
    }
});
