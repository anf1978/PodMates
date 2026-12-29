// The choices in My profile, and the backdrop that shows them.
// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NO_LANDS, type HomeLands } from "../../services/home-lands";
import { html, render } from "../../ui/html";
import { landBackdrop, setLandSource } from "../../ui/land-backdrop";
import { mount } from "./index";

let area: HTMLElement;
beforeEach(() => {
  area = document.createElement("div");
  document.body.append(area);
});
afterEach(() => {
  setLandSource(() => []);
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

it("applies each choice at once and offers the land and the deck switch only with lands on", () => {
  let value: HomeLands = NO_LANDS;
  mount(area, { current: () => value, apply: (next) => (value = next) });
  const click = (selector: string) => area.querySelector<HTMLElement>(selector)!.click();
  expect(area.querySelector("#homeLandsFollow")).toBeNull();
  click('[data-land-art="unstable"]');
  expect(area.querySelector('[data-land-art="unstable"]')!.getAttribute("aria-checked")).toBe(
    "true",
  );
  expect(area.textContent).toContain("When no deck is open");
  click('[data-land-home="B"]');
  click("#homeLandsFollow");
  expect(value).toEqual({ art: "unstable", home: "B", follow: false });
  expect(area.textContent).toContain("Always show");
});

it("swaps the pictures once they have arrived, and keeps the old ones when they can't be loaded", async () => {
  const decode = vi.fn(async () => {});
  Object.defineProperty(HTMLImageElement.prototype, "decode", {
    configurable: true,
    value: decode,
  });
  const shown = () => [...area.querySelectorAll("img")].map((img) => img.getAttribute("src"));
  const show = (...colors: string[]) => render(html`${landBackdrop(colors)}`, area);
  show("W");
  expect(shown()).toEqual([]);
  setLandSource((colors) => [...colors].map((color) => `https://cards.scryfall.io/${color}.jpg`));
  await vi.waitFor(() => expect(shown()).toEqual(["https://cards.scryfall.io/W.jpg"]));
  decode.mockRejectedValueOnce(new Error("offline"));
  show("U");
  await Promise.resolve();
  expect(shown()).toEqual(["https://cards.scryfall.io/W.jpg"]);
  show("R", "G");
  await vi.waitFor(() => expect(shown()).toHaveLength(2));
  setLandSource(() => []);
  expect(shown()).toEqual([]);
});
