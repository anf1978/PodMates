// Works out which badges the signed-in player has earned and saves the new ones. Each player's own app does this
// for them; podmates only read the result from the pod's member list. A badge, once earned, is never taken away.
import { normalizeName } from "../cards/lookup.ts";
import { detectCommander } from "../engine/commanders";
import { parseAvatar, rememberAvatars } from "../ui/avatar-model";
import {
  BADGES,
  heldBadges,
  parseBadges,
  type BadgeId,
  type BadgePerson,
  type BadgeRecord,
  type Held,
} from "../ui/badge-model";
import {
  badgeProgress,
  isReached,
  readBattle,
  type BadgeFacts,
  type BattleFact,
  type DeckFact,
  type Progress,
} from "./badge-rules";
import { isDbReady, lookupIndexes, pageContext } from "./card-data";
import { copyMyBadges, loadHostedAt, saveMyBadges } from "./cloud/badges";
import { loadAllChronicles } from "./cloud/chronicles";
import { countDeckChanges } from "./cloud/deck-log";
import { loadDeckNotes } from "./cloud/deck-notes";
import { loadAllDecks } from "./cloud/decks";
import { loadPodMembers } from "./cloud/members";
import { loadMyPods } from "./cloud/pods";
import { getCurrentUser } from "./cloud/session";
import type { PodDoc, PodMember, SavedDeck, WithId } from "./cloud/types";
import { loadUserDoc } from "./cloud/users";
import { analyzeList } from "./deck-analysis";
import { emit } from "./events";
import { dropLinkedDuplicates } from "./linked-duplicates";
import { reportError } from "./report-error";

export interface MyBadges {
  uid: string;
  held: Held;
  progress: Progress;
}

interface MyPod {
  pod: WithId<PodDoc>;
  me: PodMember | undefined;
}

/** A failed read leaves its badges for the next check. */
async function attempt<T>(read: () => Promise<T>): Promise<T | undefined> {
  try {
    return await read();
  } catch (error) {
    reportError(error, { operation: "cloud" });
    return undefined;
  }
}

/** Loads an account's saved badges and its membership of each pod (undefined when the pods can't be read). */
async function readMine(uid: string) {
  const [account, pods] = await Promise.all([
    loadUserDoc(uid),
    attempt(async () =>
      Promise.all(
        (await loadMyPods()).map(async (pod): Promise<MyPod> => ({
          pod,
          me: (await loadPodMembers(pod.id)).find((member) => member.uid === uid),
        })),
      ),
    ),
  ]);
  const avatar = parseAvatar(account?.avatar);
  rememberAvatars([{ uid, avatar }]);
  return { badges: parseBadges(account?.badges), avatar: Boolean(avatar), pods };
}

const holdings = (uid: string, badges: BadgeRecord, pods: readonly MyPod[] = []): Held => {
  const name = getCurrentUser()?.displayName || "You";
  return heldBadges([
    { uid, name, badges },
    ...pods.map(({ pod, me }): BadgePerson => ({ uid, name, awards: me?.awards, pod: pod.name })),
  ]);
};

/** The badges already on the account, without looking for new ones. */
export async function loadMyBadges(): Promise<Held> {
  const uid = getCurrentUser()?.uid;
  if (!uid) return new Map();
  const { badges, pods } = await readMine(uid);
  return holdings(uid, badges, pods);
}

const analysed = new Map<string, DeckFact | null>();

function deckFact(deck: SavedDeck): DeckFact | null {
  const key = `${deck.commander}\n${deck.list}`;
  const known = analysed.get(key);
  if (known !== undefined) return known;
  const indexes = lookupIndexes();
  const found = analyzeList(deck.list, "", deck.commander, {
    context: pageContext(),
    indexes,
    detectCommander,
  });
  const lands = found?.agg.cardsByType.Land || [];
  const landNames = new Set(lands.map((card) => card.name));
  const fact: DeckFact | null = found && {
    spark: found.commandSpark,
    speed: found.scores.speed,
    consistency: found.scores.consistency,
    versatility: found.scores.versatility,
    venom: found.scores.disruption,
    bracket: found.bracket.bracketKey,
    combo: found.winCons[0]?.label === "Infinite combo",
    colors: found.commanders
      .map((name) => indexes.byExactName.get(normalizeName(name))?.ci || "")
      .join(""),
    cards: (found.agg.deckCardNames || []).filter((name) => !landNames.has(name)),
    lands: lands.reduce((sum, card) => sum + card.qty, 0),
  };
  analysed.set(key, fact);
  return fact;
}

/** Every deck in turn, letting the page breathe between them. */
async function deckFacts(decks: readonly SavedDeck[]): Promise<DeckFact[]> {
  const out: DeckFact[] = [];
  for (const deck of decks) {
    // One deck that can't be read must not cost the player every deck badge (167).
    try {
      const fact = deck.list ? deckFact(deck) : null;
      if (fact) out.push(fact);
    } catch (error) {
      reportError(error, { operation: "deck-library" });
    }
    await new Promise((resolve) => setTimeout(resolve));
  }
  return out;
}

async function craftFacts(uid: string, decks: readonly SavedDeck[]) {
  const each = await Promise.all(
    decks.map(async ({ docId }) => {
      const ref = { uid, id: docId };
      const [changes, notes] = await Promise.all([countDeckChanges(ref), loadDeckNotes(ref)]);
      const written = Object.values(notes?.cards ?? {}).filter((note) => note.text);
      return { changes, primers: notes?.primer.trim() ? 1 : 0, notes: written.length };
    }),
  );
  const sum = (key: "changes" | "primers" | "notes") => each.reduce((n, deck) => n + deck[key], 0);
  return { changes: sum("changes"), primers: sum("primers"), notes: sum("notes") };
}

async function battleFacts(uid: string, pods: readonly MyPod[]): Promise<BattleFact[]> {
  const lists = await Promise.all(
    pods.map(async ({ pod, me }) => {
      const name = me && !me.nameClash ? me.displayName : "";
      return (await loadAllChronicles(pod.id)).map((entry) => readBattle(entry, uid, name));
    }),
  );
  return lists.flat().filter((battle) => battle !== null);
}

/** Reads only what the badges still missing need. */
async function gather(
  uid: string,
  mine: Awaited<ReturnType<typeof readMine>>,
): Promise<BadgeFacts> {
  const missing = new Set(BADGES.filter((b) => b.need && !mine.badges[b.id]).map((b) => b.id));
  const wants = (...ids: BadgeId[]) => ids.some((id) => missing.has(id));
  const wantsGroup = (group: string) => BADGES.some((b) => b.group === group && missing.has(b.id));
  const { pods } = mine;
  const facts: BadgeFacts = { avatar: mine.avatar };
  if (pods) facts.joined = pods.map(({ me }) => me?.joinedAt || 0);
  const battles =
    pods &&
    (wantsGroup("Battles") || wantsGroup("Winning") || wants("critic", "storyteller")) &&
    attempt(async () => void (facts.battles = await battleFacts(uid, pods)));
  const hosted =
    pods &&
    wants("emcee", "party-house") &&
    attempt(
      async () =>
        void (facts.hosted = (
          await Promise.all(pods.map(({ pod }) => loadHostedAt(pod.id)))
        ).flat()),
    );
  const decks =
    (wantsGroup("Decks") || wantsGroup("Crafting")) &&
    attempt(async () => {
      // Podmates never see a secret deck, so it earns nothing that would give it away.
      const open = Object.values(await loadAllDecks()).filter((deck) => !deck.secret);
      const saved = dropLinkedDuplicates(open);
      facts.deckCount = saved.length;
      await Promise.all([
        wantsGroup("Crafting") &&
          attempt(async () => void (facts.craft = await craftFacts(uid, saved))),
        wantsGroup("Decks") &&
          isDbReady() &&
          attempt(async () => void (facts.decks = await deckFacts(saved))),
      ]);
    });
  await Promise.all([battles, hosted, decks]);
  return facts;
}

/** Puts every badge into each pod whose copy lacks one (a new badge, or an earlier copy that failed). */
async function copyToPods(badges: BadgeRecord, pods: readonly MyPod[]): Promise<void> {
  await Promise.all(
    pods.map(async ({ pod, me }) => {
      if (!me) return;
      const there = parseBadges(me.badges);
      if (Object.keys(badges).every((id) => there[id as BadgeId])) return;
      await attempt(() => copyMyBadges(pod.id, badges));
    }),
  );
}

async function check(uid: string): Promise<MyBadges> {
  const mine = await readMine(uid);
  const progress = badgeProgress(await gather(uid, mine));
  const now = Date.now();
  const fresh: BadgeRecord = {};
  for (const { id, need } of BADGES)
    if (need && !mine.badges[id] && isReached(id, progress))
      fresh[id] = { at: progress[id]!.at || now, found: now };
  const badges = { ...mine.badges, ...fresh };
  const names = BADGES.filter((badge) => fresh[badge.id]).map((badge) => badge.name);
  // The account may have changed while this was working.
  if (getCurrentUser()?.uid === uid) {
    if (names.length) await saveMyBadges(fresh);
    await copyToPods(badges, mine.pods ?? []);
    if (names.length) emit("badges:earned", { names });
  }
  return { uid, held: holdings(uid, badges, mine.pods), progress };
}

let running: { uid: string; result: Promise<MyBadges> } | null = null;
let last: { uid: string; at: number } | null = null;

/** Looks for newly earned badges; null when signed out. Checks asked for at the same time share one. */
export async function checkMyBadges(): Promise<MyBadges | null> {
  const user = getCurrentUser();
  if (!user || user.isAnonymous) return null;
  if (running?.uid !== user.uid) {
    const complete = isDbReady();
    const mine = { uid: user.uid, result: check(user.uid) };
    running = mine;
    const done = () => {
      if (running === mine) running = null;
    };
    mine.result.then(() => {
      // Without the cards the deck badges were skipped, so the next background check is still due.
      if (complete) last = { uid: user.uid, at: Date.now() };
      done();
    }, done);
  }
  return running!.result;
}

/** A check in the background, unless this account had one less than `minutes` ago. */
export async function checkMyBadgesAfter(minutes: number): Promise<void> {
  const uid = getCurrentUser()?.uid;
  if (!uid || (last?.uid === uid && Date.now() - last.at < minutes * 60_000)) return;
  await attempt(checkMyBadges);
}
