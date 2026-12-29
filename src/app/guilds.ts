// Mounts War of the Guilds' "Open the Gates" button under a charted Gathering battle, for the host, and under a
// Sample a Gathering table, next to Mana Maelstrom's; and reads what each charted deck can do.
import { deckTraits, mountLaunch, type GuildSeat } from "../features/guilds";
import type { ComparisonDeck } from "../features/comparison";
import { findPageCard } from "../services/card-data";
import { battleContext, isSampleBattle, onBattleChange, podDecks } from "./battle";

function seat(deck: ComparisonDeck): GuildSeat {
  const cards = deck.agg.deckCardNames.map(findPageCard).filter((card) => !!card);
  const identity = deck.commanders.map((name) => findPageCard(name)?.ci ?? "").join("");
  return {
    name: deck.name,
    player: deck.playerName,
    uid: deck.uid,
    commander: deck.commanderLabel,
    spark: deck.commandSpark,
    colors: [..."WUBRG"].filter((c) => identity.includes(c)).join(""),
    traits: deckTraits(deck.agg, cards),
    color: deck.color,
  };
}

const area = document.getElementById("guildsLaunchArea");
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
      return isSampleBattle() ? { key: "sample", title: "Sample table", isHost: true } : null;
    },
    deckCount: () => podDecks()?.length ?? 0,
    seats: () => (podDecks() ?? []).map(seat),
  });
  onBattleChange(refresh);
}
