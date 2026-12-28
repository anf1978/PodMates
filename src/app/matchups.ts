// Supplies Matchup Lab (MyPods tab) with the signed-in player's saved decks, the Try-a-Deck library,
// podmates' shared decks, each deck's colours, Spark and bracket, closest-precon suggestions and the shared
// decklist pipeline. Nothing here writes anything.
import { detectCommander } from "../engine/commanders";
import { mount, toDeckOption, type DeckOption } from "../features/matchups";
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
import { on } from "../services/events";
import { dropLinkedDuplicates } from "../services/linked-duplicates";
import { findSameDeck, matchDeckFromList } from "../services/matchup-decks";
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
  if (!commander) return "";
  const names = [commander, ...commander.split(/\s+\/\s+(?!\/)/)];
  for (const name of names) for (const ch of findPageCard(name.trim())?.ci || "") found.add(ch);
  return "WUBRG"
    .split("")
    .filter((c) => found.has(c))
    .join("");
}

const join = (...parts: string[]) => parts.filter(Boolean).join(" · ");

const input = () => ({ context: pageContext(), indexes: lookupIndexes(), detectCommander });

const panel = document.getElementById("matchupsPanel");
if (panel) {
  const lab = mount(panel, {
    ready: isDbReady,
    signedIn: () => !!getCurrentUser(),
    async myDecks(): Promise<DeckOption[]> {
      const loaded = await refreshSavedDecks();
      const decks = loadSavedDecks();
      // A failed fetch must not read as "you have no saved decks".
      if (!loaded && !Object.keys(decks).length) throw new Error("Saved decks did not load");
      const kept = new Set(dropLinkedDuplicates(Object.values(decks)));
      return Object.entries(decks)
        .filter(([, d]) => kept.has(d))
        .map(([key, d]) => {
          const name = text(d.deckName);
          const commander = text(d.commander);
          return toDeckOption(
            {
              id: `mine:${key}`,
              group: "mine",
              label: name,
              list: d.list,
              commander,
              meta: name && name !== commander ? commander : "Your saved deck",
            },
            colorsOf,
          );
        })
        .filter((d): d is DeckOption => !!d);
    },
    savedAs: (option, saved) =>
      findSameDeck(
        option,
        [...saved].sort(
          (a, b) => Number(b.label === option.label) - Number(a.label === option.label),
        ),
        input(),
      ),
    async opponents(): Promise<DeckOption[]> {
      // Each source on its own: a podmate fetch that fails still leaves the precons.
      const [library] = await Promise.allSettled([loadDeckLibrary(), refreshPodmateDecks()]);
      if (library.status === "rejected") throw library.reason;
      const precons = (deckLibrary() || []).map((d) => {
        const precon = d.source === "precon";
        const commander = text(d.commander);
        return toDeckOption(
          {
            id: `lib:${text(d.key)}`,
            group: precon ? "precon" : "curated",
            label: d.flavorName,
            list: d.decklist,
            commander,
            meta: join(commander, text(d.archetype), precon ? text(d.setName) : "Curated example"),
          },
          colorsOf,
        );
      });
      const shared = Object.entries(podmateSavedDecks()).map(([key, d]) =>
        toDeckOption(
          {
            id: key,
            group: "podmate",
            label: d.commander,
            list: d.list,
            commander: d.commander,
            meta: `Shared by ${text(d.ownerName) || "a podmate"}`,
          },
          colorsOf,
        ),
      );
      return [...shared, ...precons].filter((d): d is DeckOption => !!d);
    },
    build: (option) => matchDeckFromList(option.list, option.commander, option.label, input()),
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

  let sent = 0;
  on("matchups:test", ({ name, commander, list }) => {
    const deck = toDeckOption(
      {
        // Each one sent is a new deck to the panel, which remembers figures by id.
        id: `chart:${++sent}`,
        group: "mine",
        label: name,
        list,
        commander,
        meta: "From your Deck Chart",
      },
      colorsOf,
    );
    if (deck) lab.test(deck);
  });
}
