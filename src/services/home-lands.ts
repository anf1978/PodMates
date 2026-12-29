// The player's background lands (160): which set's art, which land is home, and whether the background follows the
// deck. Saved per device, like the colour theme. The backdrop itself is src/ui/land-backdrop.ts.
import { LAND_COLORS, LAND_SETS, type LandColor, type LandSet } from "../data/home-lands";
import { deviceStore } from "./saved-games";

const KEY = "pm-home-lands";

export interface HomeLands {
  /** A set's id, "daily" for another set each day, or "off". */
  art: string;
  /** The land shown while no deck is open: a colour, or "theme" for the colour theme's own. */
  home: LandColor | "theme";
  /** The background changes to the open deck's colours. */
  follow: boolean;
}

export const NO_LANDS: HomeLands = { art: "off", home: "theme", follow: true };

export function loadHomeLands(): HomeLands {
  try {
    const saved = JSON.parse(deviceStore()?.getItem(KEY) ?? "null") as Partial<HomeLands> | null;
    const known = saved?.art === "daily" || LAND_SETS.some((set) => set.id === saved?.art);
    return {
      art: known ? saved!.art! : "off",
      home: LAND_COLORS.find((color) => color === saved?.home) ?? "theme",
      follow: saved?.follow !== false,
    };
  } catch {
    return NO_LANDS;
  }
}

export function saveHomeLands(value: HomeLands): void {
  try {
    deviceStore()?.setItem(KEY, JSON.stringify(value));
  } catch {
    // Storage blocked: the choice lasts for this visit.
  }
}

/** The set to show now, or null when the background is off. "daily" moves on at the player's own midnight. */
export function landSet({ art }: Pick<HomeLands, "art">, now = new Date()): LandSet | null {
  if (art !== "daily") return LAND_SETS.find((set) => set.id === art) ?? null;
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);
  return LAND_SETS[day % LAND_SETS.length]!;
}

/** The colours to show: the open deck's when following it (a colourless deck has no land here), or else home's. */
export function landColors(
  { home, follow }: Pick<HomeLands, "home" | "follow">,
  deck: readonly string[] | null,
  theme: readonly string[],
): LandColor[] {
  const lands = (colors: readonly string[]) =>
    LAND_COLORS.filter((color) => colors.includes(color));
  const open = follow && deck ? lands(deck) : [];
  if (open.length) return open;
  if (home !== "theme") return [home];
  const themed = lands(theme);
  return themed.length ? themed : ["W"]; // the Classic theme is gold
}

/** One land's picture: the painting alone, or the whole card, small. */
export const landPicture = (
  set: LandSet,
  color: LandColor,
  size: "art_crop" | "small" = "art_crop",
): string => {
  const id = set.lands[color];
  return `https://cards.scryfall.io/${size}/front/${id[0]}/${id[1]}/${id}.jpg`;
};
