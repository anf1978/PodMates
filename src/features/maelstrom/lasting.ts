// Boons that outlast the turn they were dealt ("until your next turn", "until the end of your next
// turn"), so the table can see what is still in effect. Pure: reads the game, keeps no state.
import { boonById } from "../../data/maelstrom-boons";
import type { DrawnBoon } from "./draw";
import { inProgress, type MaelstromGame } from "./state";

/** "next": ends when its player's next turn begins. "through": lasts through that turn. */
export type LastingEnd = "next" | "through";

/** How long a Boon's text lasts past its own turn, or null when it's over by then. */
export function lastingEnd(text: string): LastingEnd | null {
  if (/end of your next turn|your next end step/i.test(text)) return "through";
  if (/\b(your|their) next turn\b/i.test(text)) return "next";
  return null;
}

export interface LastingEffect {
  seat: number;
  id: string;
  end: LastingEnd;
  /** One of a choice of Boons: in effect only if the player chose it. */
  ifChosen: boolean;
}

function lastingIn(drawn: DrawnBoon, ifChosen: boolean, seat: number): LastingEffect[] {
  const boon = boonById(drawn.id);
  const end = boon ? lastingEnd(boon.text) : null;
  const own: LastingEffect[] = end ? [{ seat, id: drawn.id, end, ifChosen }] : [];
  const extras = (drawn.extras ?? []).flatMap((e) => lastingIn(e, !!drawn.chooseOne, seat));
  return [...own, ...extras];
}

/** Boons from earlier turns that are still in effect, oldest first. The Boon of the turn being
 * played is on screen already, so it isn't listed; countered Boons and players who left are not. */
export function lastingEffects(game: MaelstromGame): LastingEffect[] {
  const last = game.turns.length - 1;
  return game.turns.flatMap((turn, i) => {
    if (turn.outcome !== "resolved" || game.out.includes(turn.seat)) return [];
    if (i === last && inProgress(turn)) return [];
    const next = game.turns.slice(i + 1).find((t) => t.seat === turn.seat);
    return lastingIn(turn.boon, false, turn.seat).filter(
      (e) => !next || (e.end === "through" && inProgress(next)),
    );
  });
}
