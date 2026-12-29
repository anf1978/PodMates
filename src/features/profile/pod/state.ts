import type { PublicProfileDeck, PublicProfilePod } from "../public-types.ts";
import type { Battle, BattleMember, BattleStats } from "./battles.ts";
import type { PodDeck } from "./stats.ts";

export const POD_TABS = [
  { key: "overview", label: "Overview" },
  { key: "decks", label: "Decks" },
  { key: "style", label: "Style" },
  { key: "battles", label: "Battles" },
  { key: "versus", label: "Versus" },
] as const;
export type PodTab = (typeof POD_TABS)[number]["key"];

export interface PodPlayer {
  key: string;
  name: string;
  color: string;
  decks: number;
}

export interface PodState {
  pod: PublicProfilePod;
  tab: PodTab;
  members: BattleMember[];
  raw: PublicProfileDeck[];
  /** Null while the decks are still being read. */
  decks: PodDeck[] | null;
  read: number;
  players: PodPlayer[];
  /** Null while loading, or when the Chronicles couldn't be read (`battlesFailed`). */
  entries: Battle[] | null;
  battles: BattleStats | null;
  battlesFailed: boolean;
  art: { get(name: string): string | undefined };
  /** Whole card images, looked up when the Style tab first opens (null until then). */
  cards: { get(name: string): string | undefined } | null;
  /** The commander that stands for each player: their most played, or their highest-Spark deck. */
  faces: ReadonlyMap<string, string>;
  /** Commanders whose art stands behind the pod's name. */
  headliners: string[];
  highlighted: string | null;
  monthsBack: number;
  wholeLadder: boolean;
  versus: [string, string] | null;
}

export interface PodActions {
  update(change: Partial<PodState>): void;
  openDeck(deck: PodDeck): void;
  openPlayer(uid: string, name: string): void;
  share(): void;
}

export const faceArt = (state: PodState, key: string): string | undefined => {
  const commander = state.faces.get(key);
  return commander ? state.art.get(commander) : undefined;
};

export const playerColor = (state: PodState, key: string): string =>
  state.players.find((player) => player.key === key)?.color || "var(--gold)";
