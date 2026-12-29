// Badges (147): a player's own are saved on users/{uid} and copied to pods/{podId}/members/{uid}, where podmates
// read them; both are self-writes. A Steward's awards are written straight to the member's document, which the
// rules allow the pod's leader and co-leaders to do.
import { deleteField, getDocs, query, setDoc, where } from "./firebase";
import { gatheringsCol } from "./gatherings";
import { memberRef } from "./members";
import { requireUser } from "./session";
import { actorName, clampText } from "./shared";
import type { GatheringDoc } from "./types";
import { userRef } from "./users";
import { AWARD_NOTE, type BadgeId, type BadgeRecord } from "../../ui/badge-model";

/** Adds newly earned badges to the account. */
export async function saveMyBadges(badges: BadgeRecord): Promise<void> {
  await setDoc(userRef(requireUser().uid), { badges }, { merge: true });
}

/** Copies the player's badges into one pod's member list. */
export async function copyMyBadges(podId: string, badges: BadgeRecord): Promise<void> {
  await setDoc(memberRef(podId, requireUser().uid), { badges }, { merge: true });
}

export async function giveAward(
  podId: string,
  uid: string,
  badge: BadgeId,
  note: string,
): Promise<void> {
  const user = requireUser();
  if (user.uid === uid) throw new Error("Another Steward has to give you a badge.");
  const award = {
    at: Date.now(),
    by: user.uid,
    byName: actorName(user, "A Steward", 80),
    note: clampText(note.trim(), AWARD_NOTE),
  };
  await setDoc(memberRef(podId, uid), { awards: { [badge]: award } }, { merge: true });
}

export async function takeBackAward(podId: string, uid: string, badge: BadgeId): Promise<void> {
  requireUser();
  await setDoc(memberRef(podId, uid), { awards: { [badge]: deleteField() } }, { merge: true });
}

/** When each Gathering this person hosted in a pod was set up; ones that never started don't count. */
export async function loadHostedAt(podId: string): Promise<number[]> {
  const mine = query(gatheringsCol(podId), where("hostUid", "==", requireUser().uid));
  const out: number[] = [];
  (await getDocs(mine)).forEach((snap) => {
    const { status, createdAt, goLiveAt } = snap.data() as GatheringDoc;
    if (status === "live" || status === "ended") out.push(goLiveAt || createdAt || 0);
  });
  return out;
}
