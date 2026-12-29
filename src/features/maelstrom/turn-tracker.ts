// Mana Maelstrom's turn tracker: the shared tracker (src/ui/turn-tracker.ts) fed from the game.
import { nothing, type TemplateResult } from "../../ui/html";
import { trackerView } from "../../ui/turn-tracker";
import { gameTimeOf } from "../../services/table-turns";
import { gameTurn, phase, seatLabel, turnProgress, turnTime, type MaelstromGame } from "./state";

export { clockView, formatClock, tickClocks } from "../../ui/turn-tracker";

export function turnTrackerView(game: MaelstromGame): TemplateResult | typeof nothing {
  if (phase(game) === "setup") return nothing;
  return trackerView({
    turn: gameTurn(game),
    over: phase(game) === "over",
    gameTime: gameTimeOf(game),
    pips: turnProgress(game).map(({ seat, mark }) => ({
      name: seatLabel(game, seat),
      uid: game.seats[seat]?.uid,
      mark,
      time: turnTime(game, seat),
    })),
  });
}
