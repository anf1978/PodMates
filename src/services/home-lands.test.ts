// Which lands show behind the page, and what is remembered.
// @vitest-environment happy-dom
import { beforeEach, expect, it } from "vitest";
import { LAND_COLORS, LAND_SETS } from "../data/home-lands";
import {
  landColors,
  landPicture,
  landSet,
  loadHomeLands,
  NO_LANDS,
  saveHomeLands,
} from "./home-lands";

beforeEach(() => localStorage.clear());

it("has five different lands with a Scryfall id in every set", () => {
  const ids = LAND_SETS.flatMap((set) => LAND_COLORS.map((color) => set.lands[color]));
  expect(new Set(ids).size).toBe(LAND_SETS.length * 5);
  for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/);
  expect(landPicture(LAND_SETS[0]!, "W")).toBe(
    `https://cards.scryfall.io/art_crop/front/1/d/${LAND_SETS[0]!.lands.W}.jpg`,
  );
});

it("is off until chosen, remembers the choice and ignores a damaged or unknown one", () => {
  expect(loadHomeLands()).toEqual(NO_LANDS);
  const mine = { art: "unhinged", home: "G", follow: false } as const;
  saveHomeLands(mine);
  expect(loadHomeLands()).toEqual(mine);
  localStorage.setItem("pm-home-lands", '{"art":"gone","home":"X"}');
  expect(loadHomeLands()).toEqual(NO_LANDS);
  localStorage.setItem("pm-home-lands", "{");
  expect(loadHomeLands()).toEqual(NO_LANDS);
});

it("follows the deck, falls back to the home land, and stays put when pinned", () => {
  const theme = { home: "theme", follow: true } as const;
  expect(landColors(theme, ["G", "W"], ["U"])).toEqual(["W", "G"]);
  expect(landColors(theme, null, ["U", "R"])).toEqual(["U", "R"]);
  expect(landColors(theme, ["C"], [])).toEqual(["W"]);
  expect(landColors({ home: "B", follow: true }, null, ["U"])).toEqual(["B"]);
  expect(landColors({ home: "B", follow: false }, ["G"], ["U"])).toEqual(["B"]);
});

it("shows another set each day, going round them all", () => {
  const days = LAND_SETS.map((_, i) => landSet({ art: "daily" }, new Date(2026, 11, 20 + i, 23)));
  expect(new Set(days).size).toBe(LAND_SETS.length);
  expect(landSet({ art: "daily" }, new Date(2026, 11, 20, 1))).toBe(days[0]);
  expect(landSet({ art: "off" })).toBeNull();
});
