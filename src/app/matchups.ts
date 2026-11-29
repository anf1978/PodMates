// Supplies Matchup Lab (MyPods tab) with the signed-in player's saved decks, the Try-a-Deck library,
// podmates' shared decks, each deck's colours, Spark and bracket, closest-precon suggestions and the shared
// decklist pipeline. Nothing here writes anything.
import { detectCommander } from "../engine/commanders";
import { mount, type DeckOption } from "../features/matchups";
import {
  availableSampleDecks,
  deckLibrary,
  findPageCard,
  isDbReady,
  loadDeckLibrary,
  lookupIndexes,
  pageContext,
} from "../services/card-data";
import { getCurrentUser } from "../services/cloud/session";
import { dropLinkedDuplicates } from "../services/linked-duplicates";
import { matchDeckFromList } from "../services/matchup-decks";
import { archetypeMatch, loadAnalysisDatasets } from "../services/reference-data";
import {
  loadSavedDecks,
  podmateSavedDecks,
  refreshPodmateDecks,
  refreshSavedDecks,
} from "../services/saved-decks";
import { analyzeOneList } from "./analysis";

const text = (value: unknown) => (typeof value === "string" ? value : "");

/** A commander field's colour identity, in WUBRG order. */
function colorsOf(commander: string): string {
  const found = new Set<string>();
  const names = [commander, ...commander.split(/\s+\/\s+(?!\/)/)];
  for (const name of names) for (const ch of findPageCard(name.trim())?.ci || "") found.add(ch);
  return "WUBRG"
    .split("")
    .filter((c) => found.has(c))
    .join("");
}

const join = (...parts: string[]) => parts.filter(Boolean).join(" · ");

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
          colors: colorsOf(d.commander),
          meta: d.deckName && d.deckName !== d.commander ? d.commander : "Your saved deck",
        }));
    },
    async opponents(): Promise<DeckOption[]> {
      await Promise.all([loadDeckLibrary(), refreshPodmateDecks()]);
      const library = (deckLibrary() || []).map((d) => {
        const precon = d.source === "precon";
        return {
          id: `lib:${text(d.key)}`,
          label: text(d.flavorName) || d.commander,
          list: d.decklist,
          commander: d.commander,
          group: precon ? ("precon" as const) : ("curated" as const),
          colors: colorsOf(d.commander),
          meta: join(d.commander, text(d.archetype), precon ? text(d.setName) : "Curated example"),
        };
      });
      const shared = Object.entries(podmateSavedDecks()).map(([key, d]) => ({
        id: key,
        label: d.commander || "Shared deck",
        list: d.list,
        commander: d.commander,
        group: "podmate" as const,
        colors: colorsOf(d.commander),
        meta: `Shared by ${d.ownerName}`,
      }));
      return [...shared, ...library];
    },
    build: (option) =>
      matchDeckFromList(option.list, option.commander, option.label, {
        context: pageContext(),
        indexes: lookupIndexes(),
        detectCommander,
      }),
    describe(option) {
      const analysed = analyzeOneList(option.list, "", option.commander);
      return analysed
        ? { spark: analysed.commandSpark, bracket: `Bracket ${analysed.bracket.bracket}` }
        : null;
    },
    async suggest(option) {
      await loadAnalysisDatasets(availableSampleDecks);
      const analysed = analyzeOneList(option.list, "", option.commander);
      const match = analysed ? archetypeMatch(analysed.agg) : null;
      if (!match) return [];
      return [match.top, ...match.runnersUp].map((c) => `lib:${c.key}`);
    },
  });
}
