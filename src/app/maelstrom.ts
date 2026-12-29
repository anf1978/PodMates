// Mounts Mana Maelstrom's "Unleash the Storm" button under a charted Gathering battle, for the host,
// and under a Sample a Gathering table, so anyone can try it.
import { mountLaunch } from "../features/maelstrom";
import { battleContext, isSampleBattle, onBattleChange, podDecks } from "./battle";

const area = document.getElementById("maelstromLaunchArea");
if (area) {
  const refresh = mountLaunch(area, {
    battle: () => {
      const context = battleContext();
      if (context)
        return {
          key: context.gatheringId,
          title: context.gatheringTitle || "",
          isHost: !!context.isHost,
        };
      // A saved sample game comes back only for the same decks (loadGame), so a new sample starts fresh.
      return isSampleBattle() ? { key: "sample", title: "Sample table", isHost: true } : null;
    },
    decks: () =>
      (podDecks() ?? []).map((deck) => ({
        name: deck.name,
        player: deck.playerName,
        uid: deck.uid,
        commander: deck.commanderLabel,
        spark: deck.commandSpark,
        scores: { ...deck.scores },
        color: deck.color,
      })),
  });
  onBattleChange(refresh);
}
