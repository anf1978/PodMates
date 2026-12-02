// Dice for Mana Maelstrom. Players roll real dice at the table; the app only names which ones.
// The random source here picks Boons (tests replace it).

/** Returns a number in [0, 1). */
export type Rng = () => number;

export const cryptoRng: Rng = () => {
  const value = new Uint32Array(1);
  crypto.getRandomValues(value);
  return value[0] / 2 ** 32;
};

const DIE = /\{d(\d+)\}/g;

/** The distinct dice a Boon's text names, in order of first appearance ("d6", "d20"). */
export function diceIn(text: string): string[] {
  return [...new Set([...text.matchAll(DIE)].map((m) => `d${m[1]}`))];
}

export type TextPart = string | { die: string };

/** Splits a Boon's text into plain runs and dice, for rendering. */
export function textParts(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of text.matchAll(DIE)) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push({ die: `d${match[1]}` });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

/** "Roll a d4.", "Roll a d4 and a d20.": what the player picks up, each die once. */
export function rollCall(dice: readonly string[]): string {
  if (!dice.length) return "";
  const named = dice.map((die) => `a ${die}`);
  const list =
    named.length === 1
      ? named[0]
      : `${named.slice(0, -1).join(", ")} and ${named[named.length - 1]}`;
  return `Roll ${list}.`;
}
