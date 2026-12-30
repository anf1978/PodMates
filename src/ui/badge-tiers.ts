// How hard each badge is to earn, named like the rarities on Magic cards. The tier picks the badge's frame
// (badges.css). Stewards' awards have a tier of their own: a person gives them, so they are not easier or harder
// than one another. Nothing here is saved, so a badge can move to another tier. No DOM here.
import type { BadgeId } from "./badge-model.ts";

export const TIERS = ["common", "uncommon", "rare", "mythic", "steward"] as const;
export type Tier = (typeof TIERS)[number];

export const TIER_NAMES: Record<Tier, string> = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  mythic: "Mythic",
  steward: "Steward's award",
};

// Every id must be here: a new badge without a tier does not compile.
const TIER_OF: Record<BadgeId, Tier> = {
  dungeon: "common",
  regular: "uncommon",
  veteran: "rare",
  infinity: "mythic",
  "full-house": "common",
  "one-more": "common",
  "year-rounder": "mythic",
  mise: "common",
  "double-figures": "uncommon",
  "big-game": "rare",
  doctor: "mythic",
  "hat-trick": "rare",
  "high-five": "mythic",
  underdog: "uncommon",
  "giant-slayer": "rare",
  nemesis: "rare",
  "quick-change": "uncommon",
  "honours-even": "uncommon",
  "still-standing": "uncommon",
  "first-brew": "common",
  collector: "uncommon",
  hoarder: "rare",
  "full-spectrum": "uncommon",
  "bracket-hopper": "uncommon",
  "combo-player": "common",
  grinder: "mythic",
  turbo: "rare",
  toxic: "rare",
  clockwork: "rare",
  "swiss-army": "rare",
  "pet-card": "uncommon",
  landlord: "common",
  tinkerer: "common",
  "mad-scientist": "rare",
  author: "common",
  annotator: "uncommon",
  "one-of-us": "common",
  portrait: "common",
  emcee: "common",
  "party-house": "rare",
  critic: "uncommon",
  storyteller: "uncommon",
  "play-of-the-night": "steward",
  "rules-guru": "steward",
  "good-sport": "steward",
  "snack-hero": "steward",
  "best-dressed": "steward",
  mentor: "steward",
  "agent-of-chaos": "steward",
  politician: "steward",
  "deep-thinker": "steward",
  comeback: "steward",
  "cursed-dice": "steward",
  villain: "steward",
};

export const tierOf = (id: BadgeId): Tier => TIER_OF[id];

/** Badges that count the same thing, the easiest first. */
const LADDERS: readonly (readonly BadgeId[])[] = [
  ["dungeon", "regular", "veteran", "infinity"],
  ["mise", "double-figures", "big-game", "doctor"],
  ["hat-trick", "high-five"],
  ["first-brew", "collector", "hoarder"],
  ["tinkerer", "mad-scientist"],
  ["emcee", "party-house"],
];

export const ladderOf = (id: BadgeId): readonly BadgeId[] =>
  LADDERS.find((ladder) => ladder.includes(id)) || [];
