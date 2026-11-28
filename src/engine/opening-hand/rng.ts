// Seeded randomness for the opening-hand simulator, so the same decklist always gets the same numbers
// (golden tests, the reference set and the page agree, and a reload never changes a score).

/** FNV-1a over a string: the seed. */
export function hashSeed(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Mulberry32: a small, fast 32-bit generator. Returns a function giving floats in [0, 1). */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates shuffle into a new array. With `top`, only the first `top` positions are drawn at
 * random (each uniformly from the cards not yet placed), which is all a game that draws no further needs;
 * the rest keep an arbitrary order. */
export function shuffled<T>(items: readonly T[], rng: () => number, top = items.length): T[] {
  const out = items.slice();
  const n = Math.min(top, out.length - 1);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(rng() * (out.length - i));
    const tmp = out[i] as T;
    out[i] = out[j] as T;
    out[j] = tmp;
  }
  return out;
}
