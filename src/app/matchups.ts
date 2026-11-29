// Supplies Matchup Lab (MyPods tab) with the signed-in player's saved decks, the Try-a-Deck library,
// podmates' shared decks and the shared decklist pipeline. Nothing here writes anything.
import { detectCommander } from "../engine/commanders";
import { mount, type DeckOption } from "../features/matchups";
import {
  deckLibrary,
  isDbReady,
  loadDeckLibrary,
  lookupIndexes,
  pageContext,
} from "../services/card-data";
import { getCurrentUser } from "../services/cloud/session";
import { dropLinkedDuplicates } from "../services/linked-duplicates";
import { matchDeckFromList } from "../services/matchup-decks";
import {
  loadSavedDecks,
  podmateSavedDecks,
  refreshPodmateDecks,
  refreshSavedDecks,
} from "../services/saved-decks";

const text = (value: unknown) => (typeof value === "string" ? value : "");

const panel = document.getElementById("matchupsPanel");
if (panel) {
  mount(panel, {
    ready: isDbReady,
    signedIn: () => !!getCurrentUser(),
    async myDecks(): Promise<DeckOption[]> {
      await refreshSavedDecks();
      const decks = loadSavedDecks();
      const kept = new Set(dropLinkedDuplicates(Object.values(decks)));
      return Object.entries(decks)
        .filter(([, d]) => kept.has(d))
        .map(([key, d]) => ({
          id: `mine:${key}`,
          label: d.deckName || d.commander || "Saved deck",
          list: d.list,
          commander: d.commander,
          group: "mine" as const,
        }));
    },
    async opponents(): Promise<DeckOption[]> {
      await Promise.all([loadDeckLibrary(), refreshPodmateDecks()]);
      const library = (deckLibrary() || []).map((d) => ({
        id: `lib:${text(d.key)}`,
        label: `${text(d.flavorName) || text(d.key)} (${d.commander})`,
        list: d.decklist,
        commander: d.commander,
        group: d.source === "precon" ? ("precon" as const) : ("curated" as const),
      }));
      const shared = Object.entries(podmateSavedDecks()).map(([key, d]) => ({
        id: key,
        label: `${d.commander || "Deck"} (${d.ownerName})`,
        list: d.list,
        commander: d.commander,
        group: "podmate" as const,
      }));
      return [...shared, ...library];
    },
    build: (option) =>
      matchDeckFromList(option.list, option.commander, option.label, {
        context: pageContext(),
        indexes: lookupIndexes(),
        detectCommander,
      }),
  });
}
