import { detectWinCondition } from "../../engine/win-condition.ts";
import { TABLE_VIBE_ARCHETYPES } from "../../engine/table-feel.ts";
import { playerColors } from "../../ui/avatar-model.ts";
import type { DeckAnalysis } from "../../engine/analyze-tallies.ts";
import type {
  ColorBreakdown,
  ProfileOwner,
  PublicProfileAnalysis,
  TypeBreakdown,
} from "./public-types.ts";

const PROFILE_TYPE_PRIORITY = [
  "Planeswalker",
  "Battle",
  "Creature",
  "Kindred",
  "Artifact",
  "Enchantment",
  "Instant",
  "Sorcery",
  "Land",
  "Unknown",
];

/** A multi-type card contributes once to a pie, unlike the frequency table. */
export function primaryTypeTotalsForDeck(agg: Pick<DeckAnalysis, "cardsByType">) {
  const claimed = new Set<string>();
  const totals: Record<string, number> = {};
  for (const type of PROFILE_TYPE_PRIORITY) {
    for (const entry of agg.cardsByType[type] || []) {
      if (claimed.has(entry.name)) continue;
      claimed.add(entry.name);
      totals[type] = (totals[type] || 0) + entry.qty;
    }
  }
  return totals;
}

export function computeProfileColorBreakdown(
  decks: readonly Pick<PublicProfileAnalysis, "agg">[],
): ColorBreakdown[] {
  const totals: Record<string, number> = { W: 0, U: 0, B: 0, R: 0, G: 0, C: 0 };
  for (const { agg } of decks) {
    for (const color of ["W", "U", "B", "R", "G"]) {
      totals[color] += agg.manaPipsRequired?.[color] || 0;
    }
    // Colorless cards, not the rare literal {C} symbol, are the colorless commitment.
    totals.C += agg.colorlessNonlandCount || 0;
  }
  const total = Object.values(totals).reduce((sum, value) => sum + value, 0);
  if (total <= 0) return [];
  return Object.entries(totals)
    .filter(([, value]) => value > 0)
    .map(([color, value]) => ({ color, pct: (value / total) * 100 }))
    .sort((a, b) => b.pct - a.pct);
}

export function computeProfileTypeBreakdown(
  decks: readonly Pick<PublicProfileAnalysis, "agg">[],
): TypeBreakdown[] {
  const totals: Record<string, number> = {};
  for (const { agg } of decks) {
    for (const [type, value] of Object.entries(primaryTypeTotalsForDeck(agg))) {
      totals[type] = (totals[type] || 0) + value;
    }
  }
  const total = Object.values(totals).reduce((sum, value) => sum + value, 0);
  if (total <= 0) return [];
  return Object.entries(totals)
    .map(([type, value]) => ({ type, pct: (value / total) * 100 }))
    .sort((a, b) => b.pct - a.pct);
}

export function getDeckArchetypeLabel(deck: PublicProfileAnalysis): string {
  const winCons = detectWinCondition(deck.agg);
  if (
    winCons.length &&
    winCons[0].confidence !== "fallback" &&
    TABLE_VIBE_ARCHETYPES[winCons[0].label]
  ) {
    return winCons[0].label;
  }
  return deck.style || "Unclassified";
}

export function computeProfileArchetypeTable(decks: readonly PublicProfileAnalysis[]) {
  return decks
    .map((deck) => ({
      archetype: getDeckArchetypeLabel(deck),
      commander: deck.commanderLabel || deck.commanders.join(" / ") || deck.name,
    }))
    .sort(
      (a, b) => a.archetype.localeCompare(b.archetype) || a.commander.localeCompare(b.commander),
    );
}

const PLAYER_TYPES = ["Timmy", "Johnny", "Spike"];

/**
 * The type most of the decks lean to, from the Table vibe each one's own chart shows. A deck is worth one point, shared
 * by the types it names, so "Johnny/Spike" gives each a half; types level at the top are all named (159).
 */
export function computeProfileVibeTrait(decks: readonly PublicProfileAnalysis[]): string | null {
  const points = new Map(PLAYER_TYPES.map((type) => [type, 0]));
  for (const deck of decks) {
    const types = (deck.tableFeel?.label || "")
      .replace(/\([^)]*\)/g, "")
      .split("/")
      .map((type) => type.trim())
      .filter((type) => points.has(type));
    for (const type of types) points.set(type, points.get(type)! + 1 / types.length);
  }
  const most = Math.max(...points.values());
  return most > 0 ? PLAYER_TYPES.filter((type) => points.get(type) === most).join("/") : null;
}

export function assignPlayerColors(
  decks: readonly Pick<PublicProfileAnalysis, "_ownerUid" | "_ownerName">[],
): { colorMap: Record<string, string>; owners: ProfileOwner[] } {
  const owners: ProfileOwner[] = [];
  const seen = new Set<string>();
  for (const deck of decks) {
    const key = deck._ownerUid || deck._ownerName || "unknown";
    if (!seen.has(key)) {
      seen.add(key);
      owners.push({ key, name: deck._ownerName || "Unknown" });
    }
  }
  return { colorMap: playerColors(owners.map((owner) => owner.key)), owners };
}
