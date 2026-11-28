// Opening-hand simulator, step 1: what each library card does in a goldfished early game. A deliberately
// small model, applied the same way to every deck: lands make mana, permanent mana sources make mana
// (creatures from the next turn), one-shot mana (Lotus Petal, rituals, Spirit Guides) is spent once, land
// ramp (Rampant Growth, Cultivate) adds a land from the next turn, tutors can fetch a land when the hand
// has none, and every other card is a spell to cast with what is left.
import { classifyCard } from "../classify.ts";
import { deriveManaProduction } from "../mana.ts";
import type { DeckEntry } from "../types.ts";

export type SimKind = "land" | "source" | "oneShot" | "landRamp" | "spell";

export interface SimCard {
  name: string;
  kind: SimKind;
  /** Generic mana in the cost (front face; X counts 0). */
  generic: number;
  /** One entry per coloured pip: the colours that can pay it ("G", or "GU" for hybrid). */
  pips: string[];
  /** Colours of mana it makes ("C" colourless); empty for cards that make none. */
  produces: string;
  /** Mana a source adds each turn (one-shot sources: once). */
  output: number;
  /** Lands that always enter tapped. */
  tapped: boolean;
  /** Creatures can't tap for mana the turn they arrive. */
  creature: boolean;
  tutor: boolean;
  isCommander: boolean;
  /** Fast-path copies for the game loop: total cost, the produced colours as a bitmask (see
   * colorMask), and the pips' masks sorted narrowest first. */
  cost: number;
  prodMask: number;
  pipMasks: number[];
}

const BITS: Readonly<Record<string, number>> = { W: 1, U: 2, B: 4, R: 8, G: 16, C: 32 };

/** "WUG" -> W|U|G as bits (W 1, U 2, B 4, R 8, G 16, C 32). */
export function colorMask(colors: string): number {
  let m = 0;
  for (const ch of colors) m |= BITS[ch] || 0;
  return m;
}

/** Number of colours in a mask. */
export function bitCount(mask: number): number {
  let n = 0;
  for (let m = mask; m; m &= m - 1) n++;
  return n;
}

/** Fills the fast-path fields from the readable ones. */
export function withMasks(card: Omit<SimCard, "cost" | "prodMask" | "pipMasks">): SimCard {
  const pipMasks = card.pips.map(colorMask).sort((a, b) => bitCount(a) - bitCount(b));
  return {
    ...card,
    cost: card.generic + card.pips.length,
    prodMask: colorMask(card.produces || "C"),
    pipMasks,
  };
}

const COLORS = "WUBRG";

/** The front face's cost: "{2}{G}{G/U}" -> generic 2, pips ["G", "GU"]. Phyrexian and {2/W}
 * pips count as generic 1 (they can be paid without the colour); {X} and {C} count as 0 and 1. */
export function parseCost(cost: string): { generic: number; pips: string[] } {
  const front = (cost || "").split(" // ")[0] || "";
  let generic = 0;
  const pips: string[] = [];
  for (const m of front.matchAll(/\{([^}]+)\}/g)) {
    const sym = (m[1] || "").toUpperCase();
    if (/^\d+$/.test(sym)) generic += Number(sym);
    else if (sym === "X" || sym === "Y" || sym === "Z") continue;
    else if (sym === "C" || sym.includes("P") || /^2\//.test(sym)) generic += 1;
    else {
      const colors = [...sym].filter((ch) => COLORS.includes(ch)).join("");
      if (colors) pips.push(colors);
    }
  }
  return { generic, pips };
}

/** Lands that always enter tapped (not "unless …", not shocks/checks/fast lands that may enter untapped). */
export function entersTapped(oracle: string): boolean {
  const text = (oracle || "").toLowerCase();
  if (!/enters( the battlefield)? tapped/.test(text)) return false;
  return !/unless|you may pay|if you don't|if you control|as long as/.test(text);
}

/** Fetch lands and similar: no mana of their own, but they find a land of the deck's colours. */
function fetchesLand(oracle: string): boolean {
  return /search your library for an? [^.]*land/i.test(oracle || "");
}

/** One SimCard per library copy, plus the commanders (always available, never drawn). */
export function buildSimDeck(
  matched: readonly DeckEntry[],
  commanders: readonly string[],
  identity: string,
): { library: SimCard[]; commanders: SimCard[] } {
  const library: SimCard[] = [];
  const commanderCards: SimCard[] = [];
  const cmdNames = new Set(commanders);
  const deckColors = [...identity].filter((ch) => COLORS.includes(ch)).join("") || "C";
  for (const { qty, card } of matched) {
    if (card.b) continue;
    const traits = classifyCard(card);
    const mp = deriveManaProduction(card);
    const { generic, pips } = parseCost(card.c);
    const oracle = card.o || "";
    const creature = (card.t || "").toLowerCase().includes("creature");
    let kind: SimKind = "spell";
    let produces = mp.colors;
    let output = 0;
    if (traits.isLand) {
      kind = "land";
      if (!produces) produces = fetchesLand(oracle) ? deckColors : "C";
      output = 1;
    } else if (mp.produces && mp.ritual) {
      kind = "oneShot";
      output = 1;
    } else if (mp.produces && !traits.manaMultiplier) {
      kind = "source";
      output = traits.fastMana || traits.fastManaExtended || traits.landEngine ? 2 : 1;
      if (/\{c\}\{c\}/i.test(oracle) && output < 2) output = 2;
    } else if (traits.ramp && fetchesLand(oracle)) {
      kind = "landRamp";
      produces = deckColors;
      output = 1;
    }
    // Restrict a source's colours to the ones the deck can use; "C" stays.
    if (produces && kind !== "spell") {
      const usable = [...produces].filter((ch) => ch === "C" || deckColors.includes(ch)).join("");
      produces = usable || "C";
    }
    // Spirit Guides are exiled from the hand rather than cast.
    const free = kind === "oneShot" && /exile this card from your hand: add/i.test(oracle);
    const sim: SimCard = withMasks({
      name: card.n,
      kind,
      generic: free ? 0 : generic,
      pips: free ? [] : pips,
      produces,
      output,
      tapped: kind === "land" && entersTapped(oracle),
      creature,
      tutor: !!traits.tutor,
      isCommander: cmdNames.has(card.n),
    });
    if (sim.isCommander) {
      commanderCards.push(sim);
      continue;
    }
    for (let i = 0; i < qty; i++) library.push(sim);
  }
  return { library, commanders: commanderCards };
}
