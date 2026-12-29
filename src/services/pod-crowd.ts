// Who and what stands for a pod on MyPods: its members, and the commanders it has played lately.
import { commanderNames } from "../ui/deck-art";
import { loadRecentChronicles } from "./cloud/chronicles";
import { loadPodMembers } from "./cloud/members";
import type { PodDoc, WithId } from "./cloud/types";
import { reportError } from "./report-error";
import { loadSavedDecks, podmateSavedDecks } from "./saved-decks";

export interface PodCrowd {
  members: { uid: string; name: string }[];
  /** At most three, most played first. */
  commanders: string[];
}

const BATTLES = 8;
const read = new Map<string, Promise<{ members: PodCrowd["members"]; played: string[] }>>();

async function readPod(podId: string) {
  const [members, battles] = await Promise.all([
    loadPodMembers(podId),
    loadRecentChronicles(podId, BATTLES),
  ]);
  const times = new Map<string, number>();
  for (const deck of battles.flatMap((battle) => battle.decks || [])) {
    const { commander } = (deck || {}) as { commander?: unknown };
    const name = typeof commander === "string" ? commanderNames(commander)[0] : "";
    if (name) times.set(name, (times.get(name) || 0) + 1);
  }
  return {
    members: members.map((m) => ({ uid: m.uid, name: m.displayLabel || m.displayName })),
    played: [...times].sort((a, b) => b[1] - a[1]).map(([name]) => name),
  };
}

/** The newest saved decks of these players, for a pod with no battles yet. */
function savedCommanders(uids: ReadonlySet<string>): string[] {
  const decks = [
    ...Object.values(podmateSavedDecks()).filter((deck) => uids.has(deck.ownerUid)),
    ...Object.values(loadSavedDecks()),
  ];
  return decks
    .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))
    .flatMap((deck) => commanderNames(deck.commander || "").slice(0, 1));
}

/** Reads a pod once per visit (again when its membership changes); null when it can't be read now. */
export async function podCrowd(
  pod: Pick<WithId<PodDoc>, "id" | "memberIds">,
): Promise<PodCrowd | null> {
  const key = `${pod.id}|${[...(pod.memberIds || [])].sort().join()}`;
  let reading = read.get(key);
  if (!reading) read.set(key, (reading = readPod(pod.id)));
  try {
    const { members, played } = await reading;
    const saved = savedCommanders(new Set(members.map((m) => m.uid)));
    return { members, commanders: [...new Set([...played, ...saved])].slice(0, 3) };
  } catch (error) {
    read.delete(key);
    reportError(error, { operation: "cloud" });
    return null;
  }
}
