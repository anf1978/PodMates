// Clearing every Chronicles entry needs two Stewards (091): one asks, another agrees. The request is
// the `chronicleClearRequest` field on pods/{podId}; the agreeing Steward's client deletes the entries.
// The unchanged rules can't tell a clear from single deletes, so this gate lives in the app.
import { db, deleteDoc, deleteField, doc, getDocs, setDoc } from "./firebase";
import { chroniclesCol } from "./chronicles";
import { PM_LIMITS } from "./limits";
import { loadPodDoc } from "./pods";
import { requireUser } from "./session";
import { actorName } from "./shared";
import type { ChronicleClearRequest, PodDoc } from "./types";

/** A request older than this is ignored and can be replaced. */
export const CLEAR_REQUEST_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const podRef = (podId: string) => doc(db, "pods", podId);

/** The pod's Stewards: its leader and co-leaders. */
export function podStewards(pod: Partial<PodDoc>): string[] {
  return [...new Set([pod.leaderId || "", ...(pod.coLeaderIds || [])].filter(Boolean))];
}

/** The pod's live request, or null when there is none, it has expired or its Steward stepped down. */
export function liveClearRequest(
  pod: Partial<PodDoc>,
  now = Date.now(),
): ChronicleClearRequest | null {
  const r = pod.chronicleClearRequest;
  if (!r || !r.byUid || typeof r.at !== "number") return null;
  if (now - r.at > CLEAR_REQUEST_TTL_MS) return null;
  if (!podStewards(pod).includes(r.byUid)) return null;
  return r;
}

async function stewardPod(podId: string, uid: string): Promise<Partial<PodDoc>> {
  if (!podId) throw new Error("No pod selected");
  const pod = await loadPodDoc(podId);
  if (!podStewards(pod).includes(uid))
    throw new Error("Only the pod's Stewards can clear all Chronicles.");
  return pod;
}

/** Asks the other Stewards to agree to clear every entry. Nothing is deleted yet. */
export async function requestChronicleClear(podId: string): Promise<void> {
  const user = requireUser();
  const pod = await stewardPod(podId, user.uid);
  if (podStewards(pod).length < 2)
    throw new Error(
      "Clearing all Chronicles needs a second Steward to agree. Make a podmate a Co-Steward first.",
    );
  const request: ChronicleClearRequest = {
    byUid: user.uid,
    byName: actorName(user, "A Steward", PM_LIMITS.displayName),
    at: Date.now(),
  };
  await setDoc(podRef(podId), { chronicleClearRequest: request }, { merge: true });
}

/** Withdraws (the asker) or declines (another Steward) the pending request. */
export async function cancelChronicleClear(podId: string): Promise<void> {
  const user = requireUser();
  await stewardPod(podId, user.uid);
  await setDoc(podRef(podId), { chronicleClearRequest: deleteField() }, { merge: true });
}

/** A second Steward agrees: every entry is deleted, then the request is removed. */
export async function approveChronicleClear(podId: string): Promise<void> {
  const user = requireUser();
  const pod = await stewardPod(podId, user.uid);
  const request = liveClearRequest(pod);
  if (!request) throw new Error("There is no open request to clear the Chronicles.");
  if (request.byUid === user.uid) throw new Error("Another Steward has to agree to your request.");
  const snap = await getDocs(chroniclesCol(podId));
  const deletions: Array<Promise<void>> = [];
  snap.forEach((docSnap) => deletions.push(deleteDoc(docSnap.ref)));
  await Promise.all(deletions);
  await setDoc(podRef(podId), { chronicleClearRequest: deleteField() }, { merge: true });
}
