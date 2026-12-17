// How a deck can chain extra turns (116). The Dec 2026 brackets allow one extra turn below Bracket 4 ("no intent
// to take more than one"), so what matters is whether the deck can take a second one, not how many cards say
// "extra turn". A deck chains extra turns with two or more extra-turn cards that can follow one another, with one
// card that takes extra turns again and again (Sage of Hours, Time Sieve), or with a combo that loops them.
// Final Fortune-style cards do not chain: their extra turn ends with "you lose the game", so a second extra turn
// never comes unless the deck can end the turn, counter that trigger or stop the loss (Sundial of the Infinite,
// Stifle, Platinum Angel). One extra-turn card plus a way to recast or copy it is named, not counted: the brackets
// ask about intent, which a decklist cannot show.
import { REPEATABLE_EXTRA_TURN_SOURCES } from "../data/curated-cards.ts";
import type { DeckAnalysis } from "./analyze-tallies.ts";
import { normalizeText } from "./classify.ts";
import { PATTERNS } from "./patterns.ts";
import type { DeckEntry } from "./types.ts";

/** The deck's extra-turn cards and the cards that change whether they chain. */
export interface ExtraTurnChain {
  /** Extra-turn cards whose extra turn ends in a loss (one entry per copy). */
  selfLoss: string[];
  /** Cards that take extra turns again and again on their own. */
  repeatable: string[];
  /** Cards that end the turn, counter a triggered ability or stop the loss. */
  escapes: string[];
  /** Cards that return or recast an instant or sorcery from the graveyard, or copy a spell. Empty when no
   * extra-turn card is an instant or sorcery (they cannot recast Emrakul's cast trigger or Sage of Hours). */
  recursion: string[];
}

/** "At the beginning of that turn's end step, you lose the game." Bracketed text is a cleave cost's removal
 * (Alchemist's Gambit cleaved takes a plain extra turn), so it is dropped first. */
const SELF_LOSS = /you lose the game/;
const CLEAVE_TEXT = /\[[^\]]*\]/g;

/** End the turn (Sundial of the Infinite, Time Stop, Obeka), counter the trigger (Stifle, Disallow) or stop
 * the loss (Platinum Angel, Angel's Grace, Lich's Mirror). Life-only replacements (Phyrexian Unlife) don't help. */
const ESCAPE =
  /\bend the turn\b|counter target [^.]{0,50}triggered ability|\b(you|players) can't lose the game|if you would lose the game/;

/** Recast or copy an extra-turn spell: Mnemonic Wall, Archaeomancer, Eternal Witness, Snapcaster-style
 * flashback, Twincast. */
const RECURSION =
  /(return (up to (one|two) )?(another )?target (instant or sorcery |instant |sorcery |instant and\/or sorcery )?card from your graveyard to your hand|(instant and sorcery|instant or sorcery) cards in your graveyard have flashback|cast (target )?(instant or sorcery|instant and sorcery) (spells|cards) from your graveyard|copy target (instant or sorcery )?spell)/;

/** A combo line whose result is infinite (or repeated) extra turns. */
const TURN_LOOP = /infinite turns/i;

/** Reads the deck's extra-turn chain inputs; undefined when the deck has no extra-turn card. */
export function readExtraTurnChain(entries: readonly DeckEntry[]): ExtraTurnChain | undefined {
  const chain: ExtraTurnChain = { selfLoss: [], repeatable: [], escapes: [], recursion: [] };
  let extraTurnCards = 0,
    extraTurnSpell = false;
  for (const { qty, card } of entries) {
    const text = normalizeText(card.o);
    if (PATTERNS.extraTurn.test(text)) {
      extraTurnCards += qty;
      if (/\b(instant|sorcery)\b/i.test(card.t || "")) extraTurnSpell = true;
      if (SELF_LOSS.test(text.replace(CLEAVE_TEXT, ""))) {
        for (let i = 0; i < qty; i++) chain.selfLoss.push(card.n);
      }
      if (REPEATABLE_EXTRA_TURN_SOURCES.has(card.n)) chain.repeatable.push(card.n);
    }
    if (ESCAPE.test(text)) chain.escapes.push(card.n);
    if (RECURSION.test(text)) chain.recursion.push(card.n);
  }
  if (!extraTurnSpell) chain.recursion = [];
  return extraTurnCards > 0 ? chain : undefined;
}

/** What the deck's extra turns mean for the bracket: over the Bracket 3 limit or not, and the reasoning lines. */
export interface ExtraTurnVerdict {
  overLimit: boolean;
  lines: string[];
}

const list = (names: readonly string[]) => [...new Set(names)].join(", ");

export function readExtraTurnVerdict(agg: DeckAnalysis, maxBelowB4: number): ExtraTurnVerdict {
  const total = agg.extraTurn || 0;
  const chain = agg.extraTurnChain;
  const loops = (agg.detectedComboDetails || [])
    .map((c, i) => (TURN_LOOP.test(c.outcome || "") ? (agg.detectedCombos[i] as string) : null))
    .filter((n): n is string => !!n);
  if (!total && !loops.length) return { overLimit: false, lines: [] };

  const selfLoss = chain?.selfLoss || [];
  const escapes = chain?.escapes || [];
  const repeatable = chain?.repeatable || [];
  const strandedLoss = escapes.length ? [] : selfLoss;
  const chainable = total - strandedLoss.length;
  const lines: string[] = [];

  if (chainable > maxBelowB4)
    lines.push(
      `Contains ${chainable} extra-turn cards that can follow one another; Brackets 1–3 allow at most one.`,
    );
  if (selfLoss.length && escapes.length)
    lines.push(
      `${list(selfLoss)} would make you lose at the end of the extra turn, but ${list(escapes)} can stop that, so ${selfLoss.length === 1 ? "it counts" : "they count"} as ${selfLoss.length === 1 ? "an extra-turn card" : "extra-turn cards"}.`,
    );
  if (strandedLoss.length)
    lines.push(
      `${list(strandedLoss)}: you lose the game at the end of that extra turn, so it cannot lead into another one and is not counted toward the extra-turn limit (no card here ends the turn or stops the loss, as Sundial of the Infinite or Platinum Angel would).`,
    );
  if (repeatable.length)
    lines.push(
      `${list(repeatable)} can take extra turns again and again on ${repeatable.length === 1 ? "its" : "their"} own; Brackets 1–3 allow at most one extra turn.`,
    );
  if (loops.length) lines.push(`Loops extra turns: ${loops.join("; ")}.`);

  const overLimit = chainable > maxBelowB4 || repeatable.length > 0 || loops.length > 0;
  if (!overLimit && chainable === 1) {
    const recursion = chain?.recursion || [];
    lines.push(
      recursion.length
        ? `Contains one extra-turn card. ${list(recursion)} can recast or copy it: Brackets 1–3 allow that only if the deck is not built to take more than one extra turn.`
        : "Contains one extra-turn card: fine in any bracket as long as the deck has no way to recur or loop it.",
    );
  }
  return { overLimit, lines };
}
