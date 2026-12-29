// Offers Table mode under a charted Gathering battle (to its host) and a Sample a Gathering table, and hands a
// finished game to Chronicles. What the battle needs to be logged travels with the saved game, so a game resumed
// after the app was closed can still end properly.
import { finishBattle } from "../features/chronicles";
import type { ChronicleBattle, ChronicleBattleDeck } from "../features/chronicles/state";
import {
  mountLaunch,
  openTableMode,
  resumeTableMode,
  type TableOver,
  type TableStart,
} from "../features/table-mode";
import { forgetGame } from "../services/saved-games";
import { battleContext, isSampleBattle, onBattleChange, podDecks } from "./battle";
import { setMode } from "./mode";

interface SavedBattle {
  context: ChronicleBattle | null;
  decks: ChronicleBattleDeck[];
}

/** The battle on the page, when this player may run its table. */
function currentTable(): TableStart | null {
  const context = battleContext();
  const charted = podDecks();
  if (!charted || (context ? !context.isHost || !!context.loggedChronicleId : !isSampleBattle()))
    return null;
  const battle: SavedBattle = {
    context,
    decks: charted.map((deck) => ({
      commanderLabel: deck.commanderLabel,
      commanders: deck.commanders,
      name: deck.name,
      playerName: deck.playerName,
      uid: deck.uid,
      commandSpark: deck.commandSpark,
      style: deck.style,
      deckRef: (deck as ChronicleBattleDeck).deckRef,
    })),
  };
  return {
    key: context?.gatheringId ?? "sample",
    title: context ? context.gatheringTitle || "" : "Sample table",
    seats: charted.map((deck) => ({
      name: deck.name,
      player: deck.playerName,
      uid: deck.uid,
      commander: deck.commanderLabel,
    })),
    battle,
  };
}

const over: TableOver = (value, length, back) => {
  const battle = value as SavedBattle;
  const now = battleContext();
  // The page's own copy of the battle knows whether it has been logged since.
  const context =
    battle.context && now?.gatheringId === battle.context.gatheringId ? now : battle.context;
  if (document.getElementById("podMode")?.style.display === "none") setMode("pod");
  finishBattle({
    context,
    decks: battle.decks,
    length,
    back,
    settled: () => forgetGame("table", context?.gatheringId ?? "sample"),
    again: () => {
      const next = currentTable();
      if (next) openTableMode(next, over);
    },
  });
};

export const resumeTable = (key: string): Promise<boolean> =>
  Promise.resolve(resumeTableMode(key, over));

const area = document.getElementById("tableModeLaunchArea");
if (area)
  onBattleChange(
    mountLaunch(area, { table: currentTable, open: (from) => openTableMode(from, over) }),
  );
