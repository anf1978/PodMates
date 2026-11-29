// Matchup simulator, step 1: what a card does in a fight, on top of the opening-hand card model
// (lands, mana, costs). Deliberately small and the same for every deck:
//   creature  - power and toughness (printed; "*" counts 2), evasion (flying, menace, trample, shadow,
//               "can't be blocked" and the like) and haste;
//   removal   - destroys or exiles the opponent's biggest creature;
//   wipe      - destroys every creature, cast only when the opponent's board is clearly bigger;
//   counter   - held up; stops the opponent's biggest threat, wipe or combo piece;
//   burn      - 3 damage to the opponent (burn and drain text);
//   tokens    - a token-making instant or sorcery makes 2 power of tokens once; a token-making
//               permanent makes a 1/1 every turn it stays in play;
//   draw      - a draw instant or sorcery draws 2 cards once; a draw permanent draws 1 more each turn;
//   tutor     - finds a missing combo piece, or a land when the hand has none.
// A card with several roles takes the first in that order (counter, wipe, removal, burn, tokens, draw).
// Win combos come from the engine's combo detection: lines that win by themselves, and infinite lines
// (infinite mana, storm engines), since a deck running one also runs a way to use it.
import { classifyCard } from "../classify.ts";
import { buildSimDeck } from "../opening-hand/cards.ts";
import type { SimCard } from "../opening-hand/cards.ts";
import type { ComboDetail, DeckEntry } from "../types.ts";

export type MatchRole = "removal" | "wipe" | "counter" | "burn" | "tokens" | "draw" | "none";

export interface MatchCard extends SimCard {
  power: number;
  toughness: number;
  isCreature: boolean;
  /** Stays on the battlefield once cast (not an instant or sorcery). */
  permanent: boolean;
  evasive: boolean;
  haste: boolean;
  role: MatchRole;
  /** Castable for nothing (Force of Will, Fierce Guardianship, Deflecting Swat…). */
  free: boolean;
}

export interface MatchDeck {
  name: string;
  library: MatchCard[];
  commanders: MatchCard[];
  /** Win combos: each a list of piece names, all needed. */
  combos: string[][];
  colors: string;
}

const EVASION =
  /\b(flying|menace|trample|shadow|fear|intimidate|skulk|horsemanship|can't be blocked|unblockable)\b/i;
const FREE =
  /(rather than pay this spell's mana cost|without paying its mana cost|you may cast this spell without paying)/i;

/** A printed power or toughness: "3" -> 3, "*" or "1+*" -> 2 (or the number before "+"). */
export function statOf(text: string | undefined): number {
  if (!text) return 0;
  const n = parseInt(text, 10);
  return Number.isFinite(n) ? Math.max(n, text.includes("*") ? 2 : 0) : 2;
}

/** The combos that win by themselves or are infinite, as piece lists (at most four pieces). */
export function winCombos(details: readonly ComboDetail[]): string[][] {
  const out: string[][] = [];
  const seen = new Set<string>();
  for (const d of details) {
    const pieces = d.matchedNames?.length ? d.matchedNames : d.cards;
    const wins = d.winsAlone || d.comboClass === "win" || d.infinite;
    if (!wins || !pieces.length || pieces.length > 4) continue;
    const key = [...pieces].sort().join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push([...pieces]);
  }
  return out;
}

export function buildMatchDeck(
  name: string,
  matched: readonly DeckEntry[],
  commanders: readonly string[],
  identity: string,
  comboDetails: readonly ComboDetail[],
): MatchDeck {
  const sim = buildSimDeck(matched, commanders, identity);
  const byName = new Map(matched.map((e) => [e.card.n, e.card]));
  const enrich = (c: SimCard): MatchCard => {
    const card = byName.get(c.name);
    const traits = card ? classifyCard(card) : null;
    const oracle = card?.o || "";
    const isCreature = (card?.t || "").toLowerCase().includes("creature");
    let role: MatchRole = "none";
    if (traits) {
      if (traits.counterMagic) role = "counter";
      else if (traits.wipe) role = "wipe";
      else if (traits.removal && !isCreature) role = "removal";
      else if ((traits.burnFace || traits.drain) && !isCreature) role = "burn";
      else if (traits.tokens) role = "tokens";
      else if (traits.draw) role = "draw";
    }
    return {
      ...c,
      power: isCreature ? statOf(card?.pw) : 0,
      toughness: isCreature ? Math.max(1, statOf(card?.tg)) : 0,
      isCreature,
      permanent: !/\b(instant|sorcery)\b/i.test(card?.t || ""),
      evasive: isCreature && EVASION.test(oracle),
      haste: isCreature && /\bhaste\b/i.test(oracle),
      role,
      free: FREE.test(oracle),
    };
  };
  return {
    name,
    library: sim.library.map(enrich),
    commanders: sim.commanders.map(enrich),
    combos: winCombos(comboDetails),
    colors: [...identity].filter((ch) => "WUBRG".includes(ch)).join(""),
  };
}
