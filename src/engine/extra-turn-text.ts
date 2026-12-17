// Whether a card's own text gives its controller an extra turn (117, 118). Shared by classification (the scores)
// and the bracket's chain reading (extra-turns.ts), so both agree on which cards are extra-turn cards. Text is the
// lowercased Oracle text; reminder text is dropped here (Perch Protection's gift reminder names an extra turn).

/** One sentence that gives a turn: "take an extra turn", "takes two extra turns", "an additional turn". */
export const GIVES_TURN = /\btakes? (an|two|three) extra turns?\b|additional turn after this one/;
/** The extra turn goes to someone else: an opponent, "that player", a gift, the Hydra, a random player. */
export const FOR_OTHERS =
  /(target opponent|that player|an opponent|the hydra|the player who|chosen (player|opponent))\b[^.]*extra turn|gift an extra turn/;

export const sentences = (text: string) => text.split(/[.\n]/);

/** Lowercased Oracle text without reminder text. */
export const withoutReminders = (text: string) => text.replace(/\([^)]*\)/g, "");

/** The sentences of a card that give somebody an extra turn. */
export function turnSentences(text: string): string[] {
  return sentences(withoutReminders(text)).filter(
    (s) => GIVES_TURN.test(s) || /gift an extra turn/.test(s),
  );
}

/** True when at least one of those sentences gives the turn to the card's controller. */
export function givesOwnExtraTurn(text: string): boolean {
  return turnSentences(text).some((s) => GIVES_TURN.test(s) && !FOR_OTHERS.test(s));
}
