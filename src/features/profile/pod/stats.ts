// What the pod's saved decks say together. Pure: no DOM, no network, and it never changes a score.
import { detectWinCondition } from "../../../engine/win-condition.ts";
import type { PublicProfileAnalysis } from "../public-types.ts";

export const POD_AXES = [
  { key: "speed", label: "Speed", short: "Speed" },
  { key: "consistency", label: "Consistency", short: "Consist." },
  { key: "versatility", label: "Versatility", short: "Versat." },
  { key: "disruption", label: "Venom", short: "Venom" },
  { key: "powerLevel", label: "Power level", short: "Power" },
] as const;
export type AxisKey = (typeof POD_AXES)[number]["key"];
export type AxisValues = Record<AxisKey, number>;

/** One analysed deck, with everything the pod's charts need. */
export interface PodDeck {
  id: number;
  source: PublicProfileAnalysis;
  label: string;
  /** The first commander, for its art. */
  commander: string;
  /** Player key: the account id. */
  owner: string;
  ownerName: string;
  spark: number;
  pace: number;
  scores: AxisValues;
  bracketKey: string;
  /** Colour identity in WUBRG order, "" when colourless, null when the commander isn't known. */
  identity: string | null;
  winsWith: string;
  cards: readonly string[];
  lands: ReadonlySet<string>;
}

const average = (values: readonly number[]): number =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

const shortWin = (label: string): string => label.replace(/ \(.*\)$/, "");

export function toPodDeck(
  source: PublicProfileAnalysis,
  id: number,
  identityOf: (commander: string) => string | undefined,
): PodDeck {
  const identities = source.commanders.map(identityOf);
  const known = identities.length > 0 && identities.every((ci) => ci !== undefined);
  const label = source.commanderLabel || source.name;
  return {
    id,
    source,
    label,
    commander: source.commanders[0] || label,
    owner: source._ownerUid || source._ownerName || "unknown",
    ownerName: source._ownerName || "Unknown",
    spark: source.commandSpark ?? 0,
    pace: source.pace,
    scores: {
      speed: source.scores.speed ?? 1,
      consistency: source.scores.consistency ?? 1,
      versatility: source.scores.versatility ?? 1,
      disruption: source.scores.disruption,
      powerLevel: source.scores.powerLevel ?? 1,
    },
    bracketKey: source.bracket?.bracketKey || "",
    identity: known ? [..."WUBRG"].filter((c) => identities.join("").includes(c)).join("") : null,
    winsWith: shortWin(detectWinCondition(source.agg)[0]?.label || "Combat damage"),
    cards: source.agg.deckCardNames || [],
    lands: new Set((source.agg.cardsByType.Land || []).map((card) => card.name)),
  };
}

export function axisAverages(decks: readonly PodDeck[]): AxisValues {
  return Object.fromEntries(
    POD_AXES.map(({ key }) => [key, average(decks.map((deck) => deck.scores[key]))]),
  ) as AxisValues;
}

/** The lowest and highest deck on each axis. */
export function axisRange(decks: readonly PodDeck[]): { low: AxisValues; high: AxisValues } {
  const pick = (choose: (...values: number[]) => number) =>
    Object.fromEntries(
      POD_AXES.map(({ key }) => [key, choose(...decks.map((deck) => deck.scores[key]))]),
    ) as AxisValues;
  return { low: pick(Math.min), high: pick(Math.max) };
}

export const averageSpark = (decks: readonly PodDeck[]): number =>
  average(decks.map((deck) => deck.spark));
export const averagePace = (decks: readonly PodDeck[]): number =>
  average(decks.map((deck) => deck.pace));

export interface LadderRow {
  deck: PodDeck;
  /** Well above or below the pod's usual Spark (at least five decks, 1.5 standard deviations). */
  outlier: "above" | "below" | null;
}

export function sparkLadder(decks: readonly PodDeck[]): LadderRow[] {
  const mean = averageSpark(decks);
  const spread = Math.sqrt(average(decks.map((deck) => (deck.spark - mean) ** 2)));
  // A pod whose decks sit close together has no outliers worth naming.
  const limit = Math.max(1, spread * 1.5);
  return [...decks]
    .sort((a, b) => b.spark - a.spark || a.label.localeCompare(b.label))
    .map((deck) => ({
      deck,
      outlier:
        decks.length < 5 || Math.abs(deck.spark - mean) < limit
          ? null
          : deck.spark > mean
            ? "above"
            : "below",
    }));
}

const BASICS = new Set(
  ["Plains", "Island", "Swamp", "Mountain", "Forest"].flatMap((n) => [n, `Snow-Covered ${n}`]),
);
/** In nearly every deck anywhere, so they say nothing about this pod. */
const EVERYWHERE = new Set(["Sol Ring", "Arcane Signet", "Wastes", ...BASICS]);

function cardOwners(decks: readonly PodDeck[]): Map<string, PodDeck[]> {
  const held = new Map<string, PodDeck[]>();
  for (const deck of decks)
    for (const card of new Set(deck.cards)) {
      if (EVERYWHERE.has(card)) continue;
      const list = held.get(card);
      if (list) list.push(deck);
      else held.set(card, [deck]);
    }
  return held;
}

export interface Superlative {
  title: string;
  deck: PodDeck;
  detail: string;
}

export function superlatives(decks: readonly PodDeck[]): Superlative[] {
  if (decks.length < 2) return [];
  const best = (value: (deck: PodDeck) => number): PodDeck =>
    [...decks].sort((a, b) => value(b) - value(a) || b.spark - a.spark)[0]!;
  const top = (title: string, key: AxisKey, label: string): Superlative => {
    const deck = best((d) => d.scores[key]);
    return { title, deck, detail: `${label} ${deck.scores[key].toFixed(1)}` };
  };
  const lowest = (deck: PodDeck) => Math.min(...POD_AXES.map(({ key }) => deck.scores[key]));
  const allRounder = best(lowest);
  const out = [
    top("Fastest", "speed", "Speed"),
    top("Most venomous", "disruption", "Venom"),
    top("Most consistent", "consistency", "Consistency"),
    {
      title: "Biggest all-rounder",
      deck: allRounder,
      detail: `Nothing below ${lowest(allRounder).toFixed(1)}`,
    },
  ];
  const own = new Map<number, number>();
  for (const holders of cardOwners(decks).values())
    if (holders.length === 1) own.set(holders[0]!.id, (own.get(holders[0]!.id) || 0) + 1);
  const strangest = best((deck) => own.get(deck.id) || 0);
  const count = own.get(strangest.id) || 0;
  if (count)
    out.push({
      title: "Strangest",
      deck: strangest,
      detail: `${count} card${count === 1 ? "" : "s"} no other deck here plays`,
    });
  return out;
}

export interface CardCount {
  name: string;
  count: number;
}

/** The nonland cards in most of the pod's decks (at least two), Sol Ring and Arcane Signet aside. */
export function podFavourites(decks: readonly PodDeck[], max = 10): CardCount[] {
  return [...cardOwners(decks)]
    .filter(([name, holders]) => holders.length > 1 && !holders[0]!.lands.has(name))
    .map(([name, holders]) => ({ name, count: holders.length }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, max);
}

export interface PetCards {
  owner: string;
  ownerName: string;
  cards: CardCount[];
}

/** Per player, the cards in two or more of their own decks that nobody else in the pod plays. */
export function petCards(decks: readonly PodDeck[], max = 5): PetCards[] {
  const byOwner = new Map<string, PetCards>();
  if (new Set(decks.map((deck) => deck.owner)).size < 2) return [];
  for (const [name, holders] of cardOwners(decks)) {
    const first = holders[0]!;
    if (holders.length < 2 || holders.some((deck) => deck.owner !== first.owner)) continue;
    if (first.lands.has(name)) continue;
    const entry = byOwner.get(first.owner) || {
      owner: first.owner,
      ownerName: first.ownerName,
      cards: [],
    };
    entry.cards.push({ name, count: holders.length });
    byOwner.set(first.owner, entry);
  }
  for (const entry of byOwner.values())
    entry.cards = entry.cards
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, max);
  return [...byOwner.values()].sort((a, b) => a.ownerName.localeCompare(b.ownerName));
}

export function winStyles(decks: readonly PodDeck[]): CardCount[] {
  const tally = new Map<string, number>();
  for (const deck of decks) tally.set(deck.winsWith, (tally.get(deck.winsWith) || 0) + 1);
  return [...tally]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

const WIN_STYLES = [
  "Infinite combo",
  "Combat damage",
  "Voltron",
  "Aristocrats / slow drain",
  "Direct damage",
  "Mill",
  "Infect / Poison",
  "Extra turns",
  "Alternate win condition",
];

export const unusedWinStyles = (decks: readonly PodDeck[]): string[] =>
  WIN_STYLES.filter((style) => !decks.some((deck) => deck.winsWith === style));

const PAIRS: readonly (readonly [string, string])[] = [
  ["WU", "Azorius"],
  ["UB", "Dimir"],
  ["BR", "Rakdos"],
  ["RG", "Gruul"],
  ["WG", "Selesnya"],
  ["WB", "Orzhov"],
  ["UR", "Izzet"],
  ["BG", "Golgari"],
  ["WR", "Boros"],
  ["UG", "Simic"],
];

/** The ten two-colour pairs and how many of the pod's decks are exactly those colours. */
export const colourPairs = (decks: readonly PodDeck[]) =>
  PAIRS.map(([colors, name]) => ({
    colors,
    name,
    count: decks.filter((deck) => deck.identity === colors).length,
  }));

export interface BracketRow {
  key: string;
  owners: { owner: string; name: string; count: number }[];
  total: number;
}

export function bracketsByPlayer(decks: readonly PodDeck[]): BracketRow[] {
  return ["1-2", "3", "4", "5"]
    .map((key) => {
      const owners = new Map<string, { owner: string; name: string; count: number }>();
      const held = decks.filter((deck) => deck.bracketKey === key);
      for (const deck of held) {
        const row = owners.get(deck.owner) || { owner: deck.owner, name: deck.ownerName, count: 0 };
        row.count += 1;
        owners.set(deck.owner, row);
      }
      return { key, owners: [...owners.values()], total: held.length };
    })
    .filter((row) => row.total > 0);
}
