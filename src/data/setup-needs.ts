// Setup needs PodMates checks (099): for each phrase Commander Spellbook writes after "You have a way
// to", the rules text of a card that does it. Matched against the deck's other cards (not the combo's
// own pieces); "~" stands for the card's own name and for "this creature". Phrases not listed are shown
// on the line but not checked.
export const SETUP_NEEDS: Readonly<Record<string, RegExp>> = {
  "gain life": /\byou gain (?:\d+|x|that much|an amount of|life)|\blifelink\b|\bgain \d+ life\b/i,
  "draw a card": /\bdraw (?:a|one|two|three|four|x|\d+) cards?\b/i,
  "make an opponent lose life":
    /\b(?:each opponent|target opponent|target player|each player|that player|defending player) loses? (?:\d+|x|that much) life|\bdeals? (?:\d+|x) damage to (?:any target|each opponent|target (?:player|opponent)|each player)/i,
};
