// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AVATAR_COLORS,
  avatarFor,
  avatarHex,
  defaultColor,
  initialsOf,
  nearbyShade,
  parseAvatar,
  playerColors,
  rememberAvatars,
  type Avatar,
} from "./avatar-model";
import { artWindow } from "./avatar-canvas";
import { AVATAR_SYMBOLS } from "./avatar-symbols";
import { frameShape, playerAvatar, setAvatarArtSource } from "./avatar";
import { html, render } from "./html";

const wolf: Avatar = {
  kind: "symbol",
  symbol: "wolf",
  card: "",
  x: 50,
  y: 40,
  zoom: 1.3,
  color: "teal",
  frame: "shield",
};

afterEach(() => {
  rememberAvatars(["a", "b", "c"].map((uid) => ({ uid })));
  document.body.replaceChildren();
});

describe("reading a saved avatar", () => {
  it("keeps a valid one whole and refuses what isn't one", () => {
    expect(parseAvatar(wolf)).toEqual(wolf);
    for (const bad of [null, undefined, "wolf", [], {}, { ...wolf, kind: "photo" }])
      expect(parseAvatar(bad)).toBeNull();
    expect(parseAvatar({ ...wolf, color: "url(https://x.example)" })).toBeNull();
  });

  it("repairs values another version or person wrote", () => {
    expect(parseAvatar({ ...wolf, symbol: "nope" })).toMatchObject({
      kind: "initials",
      symbol: "",
    });
    expect(parseAvatar({ ...wolf, kind: "art", card: "  " })?.kind).toBe("initials");
    expect(
      parseAvatar({
        ...wolf,
        x: -5,
        y: "1;color:red",
        zoom: 99,
        frame: "star",
        card: "x".repeat(999),
      }),
    ).toMatchObject({ x: 0, y: 40, zoom: 3, frame: "round", card: "x".repeat(150) });
  });

  it("gives every symbol a unique id, a name and a path", () => {
    expect(new Set(AVATAR_SYMBOLS.map((symbol) => symbol.id)).size).toBe(AVATAR_SYMBOLS.length);
    expect(AVATAR_SYMBOLS.length).toBeGreaterThanOrEqual(40);
    for (const { name, path } of AVATAR_SYMBOLS) {
      expect(name).not.toBe("");
      expect(path).toMatch(/^[Mm][\d\sMmLlHhVvCcSsQqTtAaZz.,-]+$/);
    }
  });
});

it("shortens names to at most two initials", () => {
  expect(["alex", "Alex van Kim", "Élan", "🐉", "", "9 Lives"].map(initialsOf)).toEqual([
    "A",
    "AK",
    "É",
    "?",
    "?",
    "9L",
  ]);
});

describe("chart colours", () => {
  it("keeps chosen colours, shades a shared one and gives the rest colours nobody has", () => {
    const chosen: Record<string, Avatar["color"]> = { a: "teal", b: "teal" };
    const colors = playerColors(["d", "c", "b", "a"], (key) => chosen[key]);
    expect(colors.a).toBe(avatarHex("teal"));
    expect(colors.b).toBe(nearbyShade(avatarHex("teal"), 1));
    expect(new Set(Object.values(colors)).size).toBe(4);
    expect(playerColors(["a", "b", "c", "d"], (key) => chosen[key])).toEqual(colors);
  });

  it("tells more players apart than there are colours", () => {
    const keys = Array.from({ length: 30 }, (_, i) => `player-${i}`);
    expect(new Set(Object.values(playerColors(keys, () => undefined))).size).toBe(30);
    expect(AVATAR_COLORS.map((color) => color.id)).toContain(defaultColor("player-1"));
  });
});

describe("the badge", () => {
  const show = (uid: string | null, name: string) => {
    const host = document.createElement("div");
    document.body.append(host);
    render(html`<p>${playerAvatar(uid, name)}${name}</p>`, host);
    return host;
  };

  it("shows initials without adding text, then the avatar once it is known", () => {
    const host = show("a", "Alex Kim");
    expect(host.querySelector(".pm-av-in")!.getAttribute("data-initials")).toBe("AK");
    expect(host.textContent!.trim()).toBe("Alex Kim");
    expect(host.querySelector("pm-avatar")!.getAttribute("aria-hidden")).toBe("true");
    rememberAvatars([{ uid: "a", avatar: wolf }]);
    expect(host.querySelector(".pm-av-symbol svg path")).not.toBeNull();
    expect(host.querySelector<HTMLElement>(".pm-av")!.style.getPropertyValue("--av-shape")).toBe(
      frameShape("shield"),
    );
    rememberAvatars([{ uid: "a" }]);
    expect(avatarFor("a")).toBeUndefined();
    expect(host.querySelector(".pm-av-initials")).not.toBeNull();
  });

  it("shows initials until the card art arrives, and asks for each card once", async () => {
    const source = vi.fn(async (card: string) =>
      card === "Lost Card" ? null : "https://art/x.jpg",
    );
    setAvatarArtSource(source);
    rememberAvatars([{ uid: "b", avatar: { ...wolf, kind: "art", card: "Sol Ring" } }]);
    const host = show("b", "Sam");
    expect(host.querySelector(".pm-av-initials")).not.toBeNull();
    await vi.waitFor(() => expect(host.querySelector("img")).not.toBeNull());
    show("b", "Sam");
    expect(source).toHaveBeenCalledTimes(1);
    rememberAvatars([{ uid: "c", avatar: { ...wolf, kind: "art", card: "Lost Card" } }]);
    const lost = show("c", "Kim");
    await Promise.resolve();
    expect(lost.querySelector("img")).toBeNull();
  });
});

it("cuts the same part of the art for a canvas as the page shows", () => {
  expect(artWindow({ x: 50, y: 0, zoom: 1 }, 600, 400)).toEqual({ x: 100, y: 0, side: 400 });
  expect(artWindow({ x: 100, y: 100, zoom: 2 }, 600, 400)).toEqual({ x: 400, y: 200, side: 200 });
});
