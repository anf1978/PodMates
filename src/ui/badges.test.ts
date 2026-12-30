// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from "vitest";
import { avatarArt, avatarFace } from "./avatar";
import { avatarPicture, parseAvatar } from "./avatar-model";
import { AWARDS, BADGES, heldBadges, latestBadges, parseAwards, parseBadges } from "./badge-model";
import { badgeShelf, openBadgeSheet, type SheetOptions } from "./badge-shelf";
import { render } from "./html";
import { closeAllModals } from "./modal";

afterEach(() => {
  closeAllModals();
  document.body.replaceChildren();
});

it("lists 54 different badges, twelve of them for Stewards to give", () => {
  expect(new Set(BADGES.map((badge) => badge.id)).size).toBe(54);
  expect(new Set(BADGES.map((badge) => badge.art)).size).toBe(54);
  expect(AWARDS).toHaveLength(12);
});

it("keeps only known badges from a podmate's document, each kind in its own place", () => {
  const stored = {
    mise: { at: 5, found: 9 },
    regular: { at: "x" },
    comeback: { at: 7, by: "s", byName: "Sam", note: " z ".padEnd(400, "z") },
    made: { at: 1 },
    dungeon: null,
  };
  expect(parseBadges(stored)).toEqual({
    mise: { at: 5, found: 9 },
    regular: { at: 0, found: 0 },
  });
  const { comeback, ...others } = parseAwards(stored);
  expect(others).toEqual({});
  expect(comeback).toMatchObject({ at: 7, byName: "Sam" });
  expect(comeback!.note).toHaveLength(140);
  expect([parseBadges("x"), parseAwards(null)]).toEqual([{}, {}]);
});

const person = (uid: string, ids: string[], at = 1) => ({
  uid,
  name: uid,
  badges: Object.fromEntries(ids.map((id, i) => [id, { at: at + i, found: 1 }])),
});

it("shows the twelve newest, everything in the drop-down, and grey until earned", () => {
  const auto = BADGES.filter((badge) => badge.need).map((badge) => badge.id);
  const held = heldBadges([person("Ann", auto.slice(0, 13)), person("Ben", auto.slice(0, 1), 50)]);
  expect(latestBadges(held)[0]!.id).toBe(auto[0]);
  const open = vi.fn();
  const area = document.body.appendChild(document.createElement("div"));
  render(badgeShelf({ held, faces: true, empty: "None", open }), area);
  const top = area.querySelectorAll<HTMLElement>(".badge-shelf > .badge-grid > .badge-tile");
  expect(top).toHaveLength(12);
  // The name's length sets its size, so it stays on one line (165).
  const name = top[0]!.querySelector<HTMLElement>(".badge-name")!;
  expect(name.style.getPropertyValue("--letters")).toBe("16");
  expect(top[0]!.querySelectorAll("pm-avatar")).toHaveLength(2);
  expect(top[0]!.getAttribute("aria-label")).toBe("Into the dungeon, earned by Ann, Ben");
  expect(area.querySelectorAll(".badge-all .badge-tile")).toHaveLength(54);
  expect(area.querySelectorAll(".badge-all .badge-locked")).toHaveLength(41);
  top[0]!.click();
  expect(open).toHaveBeenCalledWith(BADGES[0]);
});

it("tells how a badge is earned, how far along you are, and offers an earned one as avatar", () => {
  const sheet = (id: string, options: SheetOptions) => {
    openBadgeSheet(
      BADGES.find((badge) => badge.id === id)!,
      options,
    );
    return document.querySelector<HTMLElement>("#badgeOverlay")!;
  };
  const locked = sheet("regular", { holders: [], have: 7 });
  expect(locked.textContent).toMatch(/Play 10 battles\..*You: 7 of 10.*Not earned yet/s);
  expect(locked.querySelector(".badge-use")).toBeNull();
  const use = vi.fn();
  const award = { uid: "a", name: "Ann", at: 0, byName: "Sam", note: "<b>Pie</b>", pod: "Crew" };
  const given = sheet("snack-hero", { holders: [award], useAsAvatar: use });
  expect(given.textContent).toMatch(/Given by Sam in Crew.*<b>Pie<\/b>.*Just Desserts, art by/s);
  given.querySelector<HTMLButtonElement>(".badge-use")!.click();
  expect(use).toHaveBeenCalledOnce();
  expect(document.querySelector("#badgeOverlay")).toBeNull();
});

it("draws a badge as an avatar, and falls back to initials for one it does not know", async () => {
  const saved = { kind: "badge", badge: "mise", color: "teal", frame: "square", zoom: 3 };
  const avatar = parseAvatar(saved)!;
  expect(avatarPicture(avatar)).toBe("badge:mise");
  const art = (await avatarArt(avatarPicture(avatar)))!;
  expect(art).toContain("https://cards.scryfall.io/art_crop/front/");
  const area = document.createElement("div");
  render(avatarFace(avatar, "Ann", "#fff", art), area);
  expect(area.querySelector("img")!.getAttribute("style")).toContain("scale(1)");
  expect(parseAvatar({ ...saved, badge: "nope" })).toMatchObject({ kind: "initials" });
});
