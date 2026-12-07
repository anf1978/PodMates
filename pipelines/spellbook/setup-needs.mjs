// Setup needs: the "You have a way to gain life." sentences in a Commander Spellbook combo's
// prerequisites (098+). They name something the deck must also do, without naming a card, so the app
// can look for it in the deck's rules text. Other prerequisites describe a board state ("Walking
// Ballista has two counters") and are not kept.

const NEED_RE = /\byou have a way to ([^.]+?)\s*\./gi;

/**
 * The setup needs of one Spellbook variant, lower case without the "You have a way to" prefix,
 * in order and without repeats ("gain life", "draw a card").
 * @param {{ easyPrerequisites?: string, notablePrerequisites?: string }} v
 * @returns {string[]}
 */
export function setupNeeds(v) {
  const text = `${v.easyPrerequisites || ""} ${v.notablePrerequisites || ""}`.replace(/\s+/g, " ");
  const needs = [];
  for (const m of text.matchAll(NEED_RE)) {
    const need = m[1].trim().toLowerCase();
    if (need && !needs.includes(need)) needs.push(need);
  }
  return needs;
}
