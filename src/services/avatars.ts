// Fetches what the avatars on screen need: their card art, and the members of a pod that isn't open.
import { setAvatarArtSource } from "../ui/avatar.ts";
import { fetchCardImagesBatch } from "./card-art.ts";
import { loadPodMembers } from "./cloud/members.ts";
import { reportError } from "./report-error.ts";

let batch: { names: Set<string>; result: ReturnType<typeof fetchCardImagesBatch> } | null = null;

/** One card's art. Cards asked for together (a whole member list) share one request. */
async function avatarArtUrl(card: string): Promise<string | null> {
  if (!batch) {
    const names = new Set<string>();
    batch = {
      names,
      result: new Promise((resolve) => setTimeout(resolve, 0)).then(() => {
        batch = null;
        return fetchCardImagesBatch([...names], "art_crop", false);
      }),
    };
  }
  batch.names.add(card);
  return (await batch.result).urlMap.get(card) ?? null;
}

export const connectAvatarArt = (): void => setAvatarArtSource(avatarArtUrl);

const met = new Set<string>();

/** Reads a pod's members once per visit, for their avatars (reading members records them). */
export async function meetPodmates(podId: string): Promise<void> {
  if (!podId || met.has(podId)) return;
  met.add(podId);
  try {
    await loadPodMembers(podId);
  } catch (error) {
    met.delete(podId);
    reportError(error, { operation: "cloud" });
  }
}
