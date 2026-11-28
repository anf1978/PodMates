// The standard keep rule, the same for every deck (explained in the Deck Chart's explainer text):
//
//   7 cards (the first hand and the free Commander mulligan): keep 3-5 lands; or 2 lands with a cheap mana
//   source (mana value 2 or less) or two cheap spells; or 1 land with two cheap mana sources, one of them
//   costing 0-1 (the fast-mana hands competitive decks keep).
//   Then the London mulligan: draw 7, put 1 (then 2, 3) on the bottom. Down to 6: keep 2-5 lands, or
//   1 land with a cheap mana source. Down to 5: keep 1-5 lands. Down to 4: keep anything.
//
// Cards go to the bottom in this order: lands beyond four, then the most expensive spells, keeping cheap
// mana sources and at least three lands where possible.
import type { SimCard } from "./cards.ts";

const cost = (c: SimCard) => c.generic + c.pips.length;
const isLand = (c: SimCard) => c.kind === "land";
const isCheapMana = (c: SimCard) =>
  (c.kind === "source" || c.kind === "oneShot" || c.kind === "landRamp") && cost(c) <= 2;

/** Whether to keep `hand` (the seven cards seen) when it will be cut to `keepSize` cards. */
export function isKeepable(hand: readonly SimCard[], keepSize: number): boolean {
  const lands = hand.filter(isLand).length;
  const cheapMana = hand.filter(isCheapMana);
  const cheapSpells = hand.filter((c) => !isLand(c) && cost(c) <= 2).length;
  if (keepSize >= 7) {
    if (lands >= 3 && lands <= 5) return true;
    if (lands === 2 && (cheapMana.length >= 1 || cheapSpells >= 2)) return true;
    return lands === 1 && cheapMana.length >= 2 && cheapMana.some((c) => cost(c) <= 1);
  }
  if (keepSize === 6) return (lands >= 2 && lands <= 5) || (lands === 1 && cheapMana.length >= 1);
  if (keepSize === 5) return lands >= 1 && lands <= 5;
  return true;
}

/** Which `count` cards go to the bottom: excess lands first, then the dearest non-mana spells. */
export function chooseBottom(hand: readonly SimCard[], count: number): Set<number> {
  const out = new Set<number>();
  if (count <= 0) return out;
  const landIdx = hand.map((c, i) => (isLand(c) ? i : -1)).filter((i) => i >= 0);
  for (const i of landIdx.slice(4)) if (out.size < count) out.add(i);
  const rest = hand
    .map((c, i) => ({ c, i }))
    .filter(({ c, i }) => !isLand(c) && !out.has(i))
    .sort((a, b) => Number(isCheapMana(a.c)) - Number(isCheapMana(b.c)) || cost(b.c) - cost(a.c));
  for (const { i } of rest) if (out.size < count) out.add(i);
  // A hand of nothing but lands: bottom lands, keeping three.
  for (const i of landIdx.slice(3).reverse()) if (out.size < count) out.add(i);
  for (const i of landIdx.reverse()) if (out.size < count) out.add(i);
  return out;
}
