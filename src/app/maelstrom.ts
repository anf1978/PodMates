// Mounts Mana Maelstrom's "Unleash the Storm" button under a charted Gathering battle, for the host.
import { mountLaunch } from "../features/maelstrom";
import { battleContext, onBattleChange, podDecks } from "./battle";

const area = document.getElementById("maelstromLaunchArea");
if (area) {
  const refresh = mountLaunch(area, {
    battle: () => {
      const context = battleContext();
      return context
        ? {
            key: context.gatheringId,
            title: context.gatheringTitle || "",
            isHost: !!context.isHost,
          }
        : null;
    },
    decks: () =>
      (podDecks() ?? []).map((deck) => ({
        name: deck.name,
        player: deck.playerName,
        commander: deck.commanderLabel,
        spark: deck.commandSpark,
        scores: { ...deck.scores },
        color: deck.color,
      })),
  });
  onBattleChange(refresh);
}
