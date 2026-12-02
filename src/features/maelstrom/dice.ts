// Fair dice for Mana Maelstrom. Pure apart from the default random source, which tests replace.

/** Returns a number in [0, 1). */
export type Rng = () => number;

export const cryptoRng: Rng = () => {
  const value = new Uint32Array(1);
  crypto.getRandomValues(value);
  return value[0] / 2 ** 32;
};

/** Rolls one N-sided die: 1..sides. */
export function roll(sides: number, rng: Rng): number {
  return 1 + Math.min(sides - 1, Math.floor(rng() * sides));
}

const DIE = /\{d(\d+)\}/g;

/** The distinct dice a Boon's text names, in order of first appearance ("d6", "d20"). */
export function diceIn(text: string): string[] {
  return [...new Set([...text.matchAll(DIE)].map((m) => `d${m[1]}`))];
}

/** Rolls each distinct die in the text once. */
export function rollDice(text: string, rng: Rng): Record<string, number> {
  const rolls: Record<string, number> = {};
  for (const die of diceIn(text)) rolls[die] = roll(Number(die.slice(1)), rng);
  return rolls;
}

export type TextPart = string | { die: string; value: number };

/** Splits a Boon's text into plain runs and rolled dice, for rendering. */
export function textParts(text: string, rolls: Record<string, number>): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of text.matchAll(DIE)) {
    const die = `d${match[1]}`;
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push(rolls[die] === undefined ? `{${die}}` : { die, value: rolls[die] });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
