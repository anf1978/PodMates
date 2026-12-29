// What badges there are and who holds which. A player's own badges are saved on their account and copied into each
// pod's member list; Stewards' awards live only in the member list. Other people write those documents, so
// parseBadges() and parseAwards() keep only known ids and tidy values. No DOM here.
import { BADGE_ROWS } from "./badge-list.ts";

export type BadgeId = (typeof BADGE_ROWS)[number][1];
export type BadgeGroup = (typeof BADGE_ROWS)[number][0];

export interface Badge {
  group: BadgeGroup;
  id: BadgeId;
  name: string;
  how: string;
  /** How much is needed; 0 for the ones Stewards give. */
  need: number;
  card: string;
  artist: string;
  art: string;
}

export const BADGES: readonly Badge[] = BADGE_ROWS.map(
  ([group, id, name, how, need, card, artist, scryfallId]) => ({
    group,
    id,
    name,
    how,
    need,
    card,
    artist,
    art: `https://cards.scryfall.io/art_crop/front/${scryfallId[0]}/${scryfallId[1]}/${scryfallId}.jpg`,
  }),
);
const byId = new Map<string, Badge>(BADGES.map((badge) => [badge.id, badge]));

export const findBadge = (id: unknown): Badge | undefined =>
  typeof id === "string" ? byId.get(id) : undefined;
export const AWARDS: readonly Badge[] = BADGES.filter((badge) => !badge.need);
export const BADGE_GROUPS: readonly BadgeGroup[] = [...new Set(BADGES.map((badge) => badge.group))];
export const AWARD_NOTE = 140;

/** One earned badge: the day it was earned, and when PodMates noticed (milliseconds). */
export interface Earned {
  at: number;
  found: number;
}
export type BadgeRecord = Partial<Record<BadgeId, Earned>>;

/** A Steward's award, as stored. */
export interface Award {
  at: number;
  by: string;
  byName: string;
  note: string;
}
export type AwardRecord = Partial<Record<BadgeId, Award>>;

const entries = (value: unknown): [string, Record<string, unknown>][] =>
  value && typeof value === "object"
    ? Object.entries(value).filter(([, entry]) => entry && typeof entry === "object")
    : [];
const time = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0;
const words = (value: unknown, max: number): string =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

export function parseBadges(value: unknown): BadgeRecord {
  const out: BadgeRecord = {};
  for (const [id, entry] of entries(value)) {
    const badge = findBadge(id);
    if (!badge?.need) continue;
    const at = time(entry.at);
    out[badge.id] = { at, found: time(entry.found) || at };
  }
  return out;
}

export function parseAwards(value: unknown): AwardRecord {
  const out: AwardRecord = {};
  for (const [id, entry] of entries(value)) {
    const badge = findBadge(id);
    if (!badge || badge.need) continue;
    out[badge.id] = {
      at: time(entry.at),
      by: words(entry.by, 128),
      byName: words(entry.byName, 80) || "A Steward",
      note: words(entry.note, AWARD_NOTE),
    };
  }
  return out;
}

/** Somebody who has a badge, and for a Steward's award who gave it, why and in which pod. */
export interface Holder {
  uid: string;
  name: string;
  at: number;
  byName?: string;
  note?: string;
  pod?: string;
}
export type Held = Map<BadgeId, Holder[]>;

export interface BadgePerson {
  uid: string;
  name: string;
  badges?: unknown;
  awards?: unknown;
  /** Named beside awards when they come from several pods. */
  pod?: string;
}

/** Who has which badge, the first to get each one first. */
export function heldBadges(people: readonly BadgePerson[]): Held {
  const held: Held = new Map();
  const add = (id: string, holder: Holder) =>
    held.set(id as BadgeId, [...(held.get(id as BadgeId) || []), holder]);
  for (const { uid, name, badges, awards, pod } of people) {
    for (const [id, { at }] of Object.entries(parseBadges(badges))) add(id, { uid, name, at });
    for (const [id, { at, byName, note }] of Object.entries(parseAwards(awards)))
      add(id, { uid, name, at, byName, note, ...(pod ? { pod } : {}) });
  }
  for (const holders of held.values()) holders.sort((a, b) => a.at - b.at);
  return held;
}

/** Earned badges, the latest first (by when anyone last got one). */
export function latestBadges(held: Held): Badge[] {
  const last = (badge: Badge) => held.get(badge.id)!.at(-1)!.at;
  return BADGES.filter((badge) => held.has(badge.id)).sort((a, b) => last(b) - last(a));
}

/** "badge:mise" stands for a badge's art wherever a card's name does; other names have none. */
export const badgeOfArt = (name: string): Badge | undefined =>
  name.startsWith("badge:") ? findBadge(name.slice(6)) : undefined;
