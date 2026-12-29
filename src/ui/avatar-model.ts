// What a player chose to stand for them, and who chose what. Avatars are saved on the player's own account and
// copied into each pod's member list, so other people's arrive as untrusted data: parseAvatar() keeps only
// known values. Screens read them from the register below by account id. No DOM here.
import { AVATAR_SYMBOLS } from "./avatar-symbols.ts";

/** Accounts store the ids, so never rename or remove a colour or frame; add to the end. */
export const AVATAR_COLORS = [
  { id: "amber", name: "Amber", hex: "#E0B24D" },
  { id: "sky", name: "Sky", hex: "#8AB1E0" },
  { id: "moss", name: "Moss", hex: "#8FBF78" },
  { id: "coral", name: "Coral", hex: "#E0977A" },
  { id: "lilac", name: "Lilac", hex: "#C9A0DC" },
  { id: "teal", name: "Teal", hex: "#7EC8C8" },
  { id: "rose", name: "Rose", hex: "#E58FB5" },
  { id: "olive", name: "Olive", hex: "#A9B665" },
  { id: "indigo", name: "Indigo", hex: "#7C93EA" },
  { id: "clay", name: "Clay", hex: "#C4836A" },
  { id: "silver", name: "Silver", hex: "#B9C0D0" },
  { id: "jade", name: "Jade", hex: "#4FA98C" },
] as const;

/** Each frame's corners in percent of its square; a round frame has none. */
export const AVATAR_FRAMES: readonly {
  id: "round" | "shield" | "hexagon";
  name: string;
  points: readonly (readonly [number, number])[];
}[] = [
  { id: "round", name: "Round", points: [] },
  {
    id: "shield",
    name: "Shield",
    points: [
      [50, 0],
      [72, 7],
      [95, 9],
      [95, 48],
      [91, 64],
      [82, 78],
      [68, 90],
      [50, 100],
      [32, 90],
      [18, 78],
      [9, 64],
      [5, 48],
      [5, 9],
      [28, 7],
    ],
  },
  {
    id: "hexagon",
    name: "Hexagon",
    points: [
      [50, 0],
      [94, 25],
      [94, 75],
      [50, 100],
      [6, 75],
      [6, 25],
    ],
  },
];

export type AvatarKind = "initials" | "symbol" | "art";
export type AvatarColor = (typeof AVATAR_COLORS)[number]["id"];
export type AvatarFrame = (typeof AVATAR_FRAMES)[number]["id"];

/** Every field is always saved, so switching back to a card finds it as it was. */
export interface Avatar {
  kind: AvatarKind;
  symbol: string;
  card: string;
  /** The part of the card's art shown: its centre in percent, and how far it is enlarged (1 to 3). */
  x: number;
  y: number;
  zoom: number;
  color: AvatarColor;
  frame: AvatarFrame;
}

const KINDS: readonly AvatarKind[] = ["initials", "symbol", "art"];
const MAX_CARD = 150;

const within = (value: unknown, low: number, high: number, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(high, Math.max(low, value))
    : fallback;

/** A saved avatar with every value checked, or null when none was chosen. */
export function parseAvatar(value: unknown): Avatar | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const kind = KINDS.find((each) => each === raw.kind);
  const color = AVATAR_COLORS.find((each) => each.id === raw.color)?.id;
  if (!kind || !color) return null;
  const symbol = AVATAR_SYMBOLS.find((each) => each.id === raw.symbol)?.id ?? "";
  const card = typeof raw.card === "string" ? raw.card.trim().slice(0, MAX_CARD) : "";
  const missing = (kind === "symbol" && !symbol) || (kind === "art" && !card);
  return {
    kind: missing ? "initials" : kind,
    symbol,
    card,
    x: within(raw.x, 0, 100, 50),
    y: within(raw.y, 0, 100, 40),
    zoom: within(raw.zoom, 1, 3, 1),
    color,
    frame: AVATAR_FRAMES.find((each) => each.id === raw.frame)?.id ?? "round",
  };
}

export const avatarHex = (color: AvatarColor): string =>
  AVATAR_COLORS.find((each) => each.id === color)!.hex;

/** "Alex Kim" is AK, "sam" is S: at most two letters or digits. */
export function initialsOf(name: string): string {
  const words = name.match(/[\p{L}\p{N}]+/gu) || [];
  const last = words.length > 1 ? words[words.length - 1]! : "";
  return ([...(words[0] || "?")][0]! + ([...last][0] || "")).toUpperCase();
}

const paletteIndex = (key: string): number => {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  return hash % AVATAR_COLORS.length;
};

/** The colour of a player who has not chosen one: always the same for the same account. */
export const defaultColor = (key: string): AvatarColor => AVATAR_COLORS[paletteIndex(key)]!.id;

/** A shade near `hex`, for the second, third... player with the same colour. */
export function nearbyShade(hex: string, step: number): string {
  if (step <= 0) return hex;
  const [target, amount] = [
    [255, 0.5],
    [0, 0.38],
    [255, 0.75],
  ][(step - 1) % 3]!;
  return `#${[1, 3, 5]
    .map((at) => parseInt(hex.slice(at, at + 2), 16))
    .map((part) =>
      Math.round(part + (target! - part) * amount!)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/**
 * One colour per player, for charts. Everybody keeps the colour they chose; where two chose the same, one
 * is shown in a nearby shade. The rest take their usual colour, or the next one nobody has.
 */
export function playerColors(
  keys: readonly string[],
  chosen: (key: string) => AvatarColor | undefined = (key) => avatarFor(key)?.color,
): Record<string, string> {
  const uses = AVATAR_COLORS.map(() => 0);
  const result: Record<string, string> = {};
  // Sorted, so a pod sees the same colours whichever deck loads first.
  const sorted = [...new Set(keys)].sort();
  const give = (key: string, at: number) => {
    result[key] = nearbyShade(AVATAR_COLORS[at]!.hex, uses[at]!++);
  };
  for (const key of sorted) {
    const at = AVATAR_COLORS.findIndex((each) => each.id === chosen(key));
    if (at >= 0) give(key, at);
  }
  for (const key of sorted.filter((each) => !(each in result))) {
    const [start, least] = [paletteIndex(key), Math.min(...uses)];
    const order = AVATAR_COLORS.map((_, i) => (start + i) % AVATAR_COLORS.length);
    give(
      key,
      order.find((i) => uses[i] === least)!,
    );
  }
  return result;
}

/* The register: every account's avatar this page has read so far. */
const known = new Map<string, Avatar>();
const listeners = new Set<() => void>();

export const avatarFor = (uid: string): Avatar | undefined => known.get(uid);

/** Records what these accounts chose; one without a (valid) avatar goes back to initials. */
export function rememberAvatars(people: readonly { uid: string; avatar?: unknown }[]): void {
  let changed = false;
  for (const { uid, avatar } of people) {
    const next = parseAvatar(avatar);
    if (JSON.stringify(next) === JSON.stringify(known.get(uid) ?? null)) continue;
    changed = true;
    if (next) known.set(uid, next);
    else known.delete(uid);
  }
  if (changed) for (const listener of [...listeners]) listener();
}

export function onAvatars(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
