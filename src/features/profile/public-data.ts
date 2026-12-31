import { normalizeName } from "../../cards/lookup.ts";
import { loadPodmateDecks } from "../../services/cloud/decks.ts";
import { loadAllChronicles } from "../../services/cloud/chronicles.ts";
import { loadPodMembers } from "../../services/cloud/members.ts";
import { loadMyPods } from "../../services/cloud/pods.ts";
import { getCurrentUser } from "../../services/cloud/session.ts";
import type { ChronicleDoc, PodMember } from "../../services/cloud/types.ts";
import { commanderKey } from "../../services/commander-key.ts";
import { publicProfileRuntime } from "./public-runtime.ts";
import type { ColorBreakdown, PublicProfileAnalysis, PublicProfileDeck } from "./public-types.ts";

export async function getPlayerRawDecksForProfile(uid: string): Promise<PublicProfileDeck[]> {
  const runtime = publicProfileRuntime();
  if (uid === getCurrentUser()?.uid) {
    return runtime.dropLinkedDuplicates(
      Object.values(runtime.loadSavedDecks()).filter(
        (deck) => typeof deck === "object" && deck.secret !== true,
      ),
    );
  }
  try {
    return runtime.dropLinkedDuplicates(Object.values(await loadPodmateDecks(uid)));
  } catch {
    return [];
  }
}

function analyzeDeckForProfile(deck: PublicProfileDeck): PublicProfileAnalysis | null {
  if (!deck?.list || !deck.commander) return null;
  const result = publicProfileRuntime().analyzeOneList(
    deck.list,
    deck.player || "",
    deck.commander,
  );
  if (!result) return null;
  result._ownerUid = deck._ownerUid || null;
  result._ownerName = deck._ownerName || deck.player || "";
  result._rawList = deck.list;
  result._rawCommander = deck.commander;
  result._docId = deck.docId;
  result._savedAt = deck.savedAt;
  return result;
}

const present = (deck: PublicProfileAnalysis | null): deck is PublicProfileAnalysis =>
  deck !== null;

export const analyzeDecksForProfile = (
  rawDecks: readonly PublicProfileDeck[],
): PublicProfileAnalysis[] => rawDecks.map(analyzeDeckForProfile).filter(present);

/** The same, giving the page a turn every 40 ms so a big pod never freezes it; stops once not `alive`. */
export async function analyzeDecksInSlices(
  rawDecks: readonly PublicProfileDeck[],
  progress: (read: number) => void,
  alive: () => boolean,
): Promise<PublicProfileAnalysis[]> {
  const out: (PublicProfileAnalysis | null)[] = [];
  let started = performance.now();
  for (const deck of rawDecks) {
    out.push(analyzeDeckForProfile(deck));
    if (performance.now() - started < 40) continue;
    progress(out.length);
    await new Promise((resolve) => setTimeout(resolve));
    if (!alive()) break;
    started = performance.now();
  }
  return out.filter(present);
}

export async function getPodRawDecksForProfile(
  podId: string,
  known?: readonly Pick<PodMember, "uid" | "displayLabel" | "displayName">[],
): Promise<PublicProfileDeck[]> {
  let members: NonNullable<typeof known>;
  try {
    members = known || (await loadPodMembers(podId));
  } catch {
    return [];
  }
  const perMember = await Promise.all(
    members.map(async (member) => {
      const decks = await getPlayerRawDecksForProfile(member.uid);
      return decks.map((deck) => ({
        ...deck,
        _ownerUid: member.uid,
        _ownerName: member.displayLabel || member.displayName || "Podmate",
      }));
    }),
  );
  return perMember.flat();
}

interface PlayedDeck {
  commander?: string;
  uid?: string;
  player?: string;
}

function playedDeck(value: unknown): PlayedDeck | null {
  if (!value || typeof value !== "object") return null;
  const deck = value as Record<string, unknown>;
  return {
    commander: typeof deck.commander === "string" ? deck.commander : undefined,
    uid: typeof deck.uid === "string" ? deck.uid : undefined,
    player: typeof deck.player === "string" ? deck.player : undefined,
  };
}

interface PodBattles {
  battles: Pick<ChronicleDoc, "decks">[];
  nameIsUnique: boolean;
}

async function podBattles(podId: string, uid: string): Promise<PodBattles> {
  const [battles, members] = await Promise.all([
    loadAllChronicles(podId).catch(() => []),
    // Historical entries have only a player name; retain the legacy fallback.
    loadPodMembers(podId).catch(() => []),
  ]);
  return { battles, nameIsUnique: !members.find((member) => member.uid === uid)?.nameClash };
}

/**
 * The commander this player has taken into the most battles, across every pod the viewer shares with them (159);
 * null when no battle of theirs is known. Battles, rather than saved decks, decide.
 */
export async function computeMostUsedCommander(
  displayName: string,
  colors: readonly ColorBreakdown[],
  uid: string,
): Promise<string | null> {
  let pods: PodBattles[];
  try {
    const shared = (await loadMyPods()).filter((pod) => (pod.memberIds || []).includes(uid));
    pods = await Promise.all(shared.map((pod) => podBattles(pod.id, uid)));
  } catch {
    return null;
  }
  const names = new Map<string, string>();
  const tally = new Map<string, number>();
  for (const { battles, nameIsUnique } of pods) {
    for (const value of battles.flatMap((battle) => battle.decks || [])) {
      const deck = playedDeck(value);
      const key = commanderKey(deck?.commander);
      if (!deck?.commander || !key) continue;
      const mine = deck.uid ? deck.uid === uid : nameIsUnique && deck.player === displayName;
      if (!mine) continue;
      const name = names.get(key) ?? deck.commander;
      names.set(key, name);
      tally.set(name, (tally.get(name) || 0) + 1);
    }
  }
  if (!tally.size) return null;
  const maxCount = Math.max(...tally.values());
  const tied = [...tally.keys()].filter((name) => tally.get(name) === maxCount);
  if (tied.length === 1) return tied[0];
  const colorPct = Object.fromEntries(colors.map((color) => [color.color, color.pct]));
  const indexes = publicProfileRuntime().getIndexes();
  const score = (name: string) => {
    const card = indexes?.byExactName.get(normalizeName(name));
    return (card?.ci || "").split("").reduce((sum, color) => sum + (colorPct[color] || 0), 0);
  };
  tied.sort((a, b) => score(b) - score(a));
  return tied[0];
}
