// users/{uid}/decks: saved decks, shared read-only with podmates unless marked secret.
import {
  collection,
  db,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "./firebase";
import { logActivity } from "./activity";
import { recordDeckChange } from "./deck-log";
import { PM_LIMITS } from "./limits";
import { requireUser } from "./session";
import { shouldAnnounceUpdate, type UpdateNotice } from "./deck-update-notice";
import { capCheckTimeout, countDocs, deckListProblem, requireText, safeDocId } from "./shared";
import type { DeckDoc, DeckInput, PodmateDeck, SavedDeck } from "./types";
import { reportError } from "../report-error";

export const decksCol = (uid: string) => collection(db, "users", uid, "decks");
export const deckRef = (uid: string, id: string) => doc(db, "users", uid, "decks", id);

// docIdOverride targets a deck by its real, stable document ID rather than its display key --
// essential for a linked deck's mirror (linked-{platform}-{deckId}).
// The stored deck before this save. A failed read is treated as "it exists" (so the saved-deck cap
// is not applied) with an unknown list (so no update notice is sent).
async function readExistingDeck(
  ref: ReturnType<typeof deckRef>,
): Promise<{ exists: boolean; list: string | null; commander: string }> {
  try {
    const snap = await capCheckTimeout(getDoc(ref));
    if (!snap.exists()) return { exists: false, list: null, commander: "" };
    const data = snap.data() as Partial<DeckDoc>;
    return { exists: true, list: String(data.list ?? ""), commander: String(data.commander ?? "") };
  } catch (e) {
    reportError(e, { operation: "cloud" });
    return { exists: true, list: null, commander: "" };
  }
}

// New, non-secret decks always tell the pod ("charted a new deck"). Overwrites tell it only when
// the card list changed, as a "deck" notice with ref "updated" (the live rules accept only the
// existing notice types); `updateNotice` says how (see deck-update-notice.ts).
// Resolves with the id of the document written, which is not the deck's name (see safeDocId).
export async function saveDeck(
  key: string,
  entry: DeckInput,
  docIdOverride?: string,
  options: { updateNotice?: UpdateNotice } = {},
): Promise<string> {
  const user = requireUser();
  if (!key) throw new Error("Cannot save a deck with no name.");
  const L = PM_LIMITS;
  requireText(key, L.deckKey, "Deck name");
  requireText(entry.deckName || key, L.deckName, "Deck name");
  requireText(entry.commander || "", L.commanderName, "Commander name");
  requireText(entry.player || "", L.playerName, "Player name");
  const listProblem = deckListProblem(entry.list || "");
  if (listProblem) throw new Error(listProblem);
  const deckId = safeDocId(docIdOverride || key);
  const ref = deckRef(user.uid, deckId);
  // Overwriting an existing deck never counts against the cap -- only creating a new one does.
  const existing = await readExistingDeck(ref);
  const deckExisted = existing.exists;
  if (L.maxSavedDecks && !deckExisted) {
    const have = await countDocs(decksCol(user.uid));
    if (have >= L.maxSavedDecks)
      throw new Error(
        `You've reached the limit of ${L.maxSavedDecks} saved decks. Delete one you no longer use to make room.`,
      );
  }
  // Merged, so the Deck Log's counters and first-saved date on an existing deck survive a re-save.
  await setDoc(
    ref,
    {
      key,
      commander: entry.commander || "",
      player: entry.player || "",
      list: entry.list || "",
      deckName: entry.deckName || key,
      savedAt: entry.savedAt || Date.now(),
      secret: entry.secret === true,
      updatedAt: serverTimestamp(),
      ...(deckExisted ? {} : { firstSavedAt: Date.now() }),
    },
    { merge: true },
  );
  // Deck Log change entry (also for secret decks: it is the owner's own history). Restores and
  // mirror repairs (updateNotice false) are not edits.
  if (deckExisted && existing.list !== null && options.updateNotice !== false)
    void recordDeckChange(
      { uid: user.uid, id: deckId },
      { list: existing.list, commander: existing.commander },
      { list: entry.list || "", commander: entry.commander || "" },
    );
  if (entry.secret === true) return deckId;
  if (!deckExisted) logActivity("deck", entry.deckName || key);
  else if (
    shouldAnnounceUpdate(options.updateNotice ?? "now", {
      uid: user.uid,
      deckId,
      before: existing.list,
      after: entry.list || "",
      now: Date.now(),
    })
  )
    logActivity("deck", entry.deckName || key, { ref: "updated" });
  return deckId;
}

/** `docId` is the deck's real document id: a linked deck's is not made from its name. An update, not a merge, so
 * that a wrong or deleted id fails instead of leaving a deck with no name or cards. */
export async function setDeckSecret(key: string, secret: unknown, docId?: string): Promise<void> {
  const user = requireUser();
  await updateDoc(deckRef(user.uid, docId || safeDocId(key)), {
    secret: secret === true,
    updatedAt: serverTimestamp(),
  });
}

// A docIdOverride is a REAL document id taken straight from Firestore, so it is already in its
// final (encoded) form. Try the id as given first, then the encoded key; whichever exists is
// deleted, and the result is checked so a failure can never look like success (Firestore reports
// a delete of a missing document as success).
export async function deleteDeck(key: string, docIdOverride?: string): Promise<boolean> {
  const user = requireUser();
  const ids: string[] = [];
  [docIdOverride, safeDocId(key || ""), key].forEach((x) => {
    if (x && !ids.includes(x) && !String(x).includes("/")) ids.push(x);
  });
  let found = false;
  for (const id of ids) {
    const ref = deckRef(user.uid, id);
    let snap = null;
    try {
      snap = await getDoc(ref);
    } catch (err) {
      reportError(err, { operation: "cloud" });
      snap = null;
    }
    if (snap && snap.exists()) {
      await deleteDoc(ref);
      found = true;
      const again = await getDoc(ref).catch((err: unknown) => {
        reportError(err, { operation: "cloud" });
        return null;
      });
      if (again && again.exists())
        throw new Error("The deck could not be deleted. Please try again.");
    }
  }
  if (!found && ids.length)
    await deleteDoc(deckRef(user.uid, ids[0])).catch((err: unknown) =>
      reportError(err, { operation: "cloud" }),
    );
  return found;
}

export async function loadAllDecks(): Promise<Record<string, SavedDeck>> {
  const user = requireUser();
  const snap = await getDocs(decksCol(user.uid));
  const out: Record<string, SavedDeck> = {};
  snap.forEach((docSnap) => {
    const d = docSnap.data() as DeckDoc;
    // Left by an earlier version's secret toggle (167): only a `secret` field, no deck.
    if (!d.key && !d.list) return;
    out[d.key] = {
      list: d.list,
      commander: d.commander,
      player: d.player,
      deckName: d.deckName,
      savedAt: d.savedAt,
      secret: d.secret === true,
      docId: docSnap.id,
    };
    // A deck saved before the secret toggle existed has no `secret` field, which a podmate's
    // `where('secret', '==', false)` query can never match. Backfill it the next time its OWNER
    // views their own decks (always a legal self-write).
    if (d.secret === undefined) {
      updateDoc(docSnap.ref, { secret: false }).catch((err: unknown) =>
        reportError(err, { operation: "cloud" }),
      );
    }
  });
  return out;
}

// Reads ANOTHER user's saved decks -- only succeeds if firestore.rules allows it (shared pod).
// A denial is treated as "nothing shared".
export async function loadPodmateDecks(uid: string): Promise<Record<string, PodmateDeck>> {
  requireUser();
  try {
    return await loadPodmateDecksRaw(uid);
  } catch (err) {
    reportError(err, { operation: "cloud" });
    return {};
  }
}

/** One of a podmate's shared decks, found by the name a deck notice shows (its deck name or its
 * key; notice subjects are cut at 160 characters). Null when it is no longer shared or readable. */
export async function findPodmateDeck(
  uid: string,
  name: string,
): Promise<(PodmateDeck & { key: string; deckName: string }) | null> {
  requireUser();
  const wanted = String(name || "");
  if (!uid || !wanted) return null;
  try {
    const snap = await getDocs(query(decksCol(uid), where("secret", "==", false)));
    let found: (PodmateDeck & { key: string; deckName: string }) | null = null;
    snap.forEach((docSnap) => {
      const d = docSnap.data() as DeckDoc;
      const names = [d.deckName || d.key, d.key];
      const match = names.some(
        (n) => n === wanted || (wanted.length >= 160 && String(n).startsWith(wanted)),
      );
      if (match && !found)
        found = {
          key: d.key,
          deckName: d.deckName || d.key,
          list: d.list,
          commander: d.commander,
          player: d.player,
          savedAt: d.savedAt,
          secret: false,
          docId: docSnap.id,
        };
    });
    return found;
  } catch (err) {
    reportError(err, { operation: "cloud" });
    return null;
  }
}

// Same query, but lets a real permission error through. Must filter explicitly on `secret ==
// false`, matching the rule's own condition; `!= true` would hide decks missing the field.
export async function loadPodmateDecksRaw(uid: string): Promise<Record<string, PodmateDeck>> {
  requireUser();
  const snap = await getDocs(query(decksCol(uid), where("secret", "==", false)));
  const out: Record<string, PodmateDeck> = {};
  snap.forEach((docSnap) => {
    const d = docSnap.data() as DeckDoc;
    if (!d.key && !d.list) return; // as in loadAllDecks()
    out[d.key] = {
      list: d.list,
      commander: d.commander,
      player: d.player,
      savedAt: d.savedAt,
      secret: false,
      docId: docSnap.id,
    };
  });
  return out;
}
