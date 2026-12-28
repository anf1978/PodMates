// Mounts Deck Chart with the page's card data and deck-form helpers, and registers Chart Deck as
// the shared chart runner (src/services/current-chart.ts).
import { mount } from "../features/deck-chart";
import type { InteractionTags, KnowledgeJson, KnowCard } from "../features/deck-chart/interactions";
import {
  availableSampleDecks,
  cardDb,
  interactionTags,
  isDbReady,
  knowledge,
  loadKnowledge,
  lookupIndexes,
} from "../services/card-data";
import { currentChart, setChartRunner } from "../services/current-chart";
import { decklistProblem } from "../services/decklist-limits";
import { autoFillDeckName } from "../services/deck-form";
import { emit } from "../services/events";
import { setMode } from "./mode";

const chart = mount({
  dbReady: isDbReady,
  indexes: lookupIndexes,
  deckListProblem: (raw) => decklistProblem(raw),
  autoFillDeckName,
  availableSampleDecks: (decks) => availableSampleDecks(decks),
  cards: cardDb,
  tags: () => interactionTags() as InteractionTags,
  loadKnowledge,
  compare: ({ deckName, commanders }) => {
    setMode("pod");
    const panel = document.getElementById("matchupsPanel");
    emit("matchups:test", {
      name: deckName,
      commander: commanders.join(" / "),
      list: (currentChart().matched ?? []).map((m) => `${m.qty} ${m.card.n}`).join("\n"),
    });
    panel?.scrollIntoView({ behavior: "smooth", block: "start" });
  },
  knowledge: () => {
    const { json, byName } = knowledge();
    return { json: json as KnowledgeJson, byName: byName as Map<string, KnowCard> };
  },
});

setChartRunner(chart.runAnalysis);
