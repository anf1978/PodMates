import type { DeckAnalysis } from "./analyze-tallies.ts";
import type { SpiritBand } from "./spark.ts";
import type { ComboDetail, ManaCurvePoint } from "./types.ts";
import { PERMANENT_FAST_MANA } from "../data/game-changers.ts";
import { scorePowerLevel } from "./axes/power-level.ts";
import { computeManaCurve } from "./axes/shared.ts";
import { detectSpiritBand } from "./spark.ts";
import { readExtraTurnVerdict } from "./extra-turns.ts";

// ---- Official bracket limits (Commander Brackets update, Dec 14, 2026) ----
// Brackets 1-2 (Exhibition, Battlecruiser): no Game Changers, no two-card combos, at most one extra-turn card,
// no mass land denial. Bracket 3 (Clash): up to three Game Changers, none from the Permanent Fast Mana category,
// otherwise as Brackets 1-2. Bracket 4 (High-Power): up to six Game Changers, at most three of them Permanent
// Fast Mana; two-card combos and extra turns allowed; still no mass land denial. Bracket 5 (Unlimited): no
// limits. Brackets 1 and 2 share every card rule and differ only in intent, so a decklist shows "1-2".
export const B3_MAX_GAME_CHANGERS = 3;

export const B4_MAX_GAME_CHANGERS = 6;

export const B4_MAX_FAST_MANA = 3;

/** Extra-turn cards allowed below Bracket 4 ("no intent to take more than one extra turn"). */
export const B3_MAX_EXTRA_TURN_CARDS = 1;

// How soon a two-card combo could be online in THIS deck. Since Dec 14, 2026 speed no longer decides the bracket
// (any two-card combo is Bracket 4 at least), but the turn is still shown beside each combo, and the Spirit Band's
// "slower combo line" signal (spark.ts, calibrated) still uses this cut-off: a combo is "early" when it could be
// online by turn five. "Online" is judged with the deck's own mana model (computeManaCurve): either both pieces fit
// in one turn's mana, or they are cast on consecutive turns, cheapest first, each paid from that turn's mana. It
// looks only at mana, not at drawing the pieces.
export const EARLY_COMBO_BY_TURN = 5;

export function earliestComboTurn(
  detail: Pick<ComboDetail, "totalCastCost" | "pieceCosts" | "pieceCount">,
  manaCurve: readonly ManaCurvePoint[],
): number | null {
  const manaAt = (t: number) => (manaCurve[t] && manaCurve[t].mana) || 0;
  const total = detail.totalCastCost || 0;
  let costs = detail.pieceCosts && detail.pieceCosts.length ? detail.pieceCosts.slice() : null;
  if (!costs) {
    const n = Math.max(detail.pieceCount || 2, 1);
    costs = Array(n).fill(total / n);
  }
  costs.sort((x, y) => x - y);
  const n = costs.length;
  for (let T = 1; T <= 10; T++) {
    if (manaAt(T) >= total) return T; // everything fits in one turn
    let ok = true; // or one piece per turn, ending on turn T
    for (let k = 0; k < n; k++) {
      const t = T - (n - 1 - k);
      if (t < 1 || manaAt(t) < (costs[k] as number)) {
        ok = false;
        break;
      }
    }
    if (ok) return T;
  }
  return null; // not within ten turns
}

export function comboIsEarly(
  detail: Pick<ComboDetail, "totalCastCost" | "pieceCosts" | "pieceCount">,
  manaCurve: readonly ManaCurvePoint[],
): boolean {
  const t = earliestComboTurn(detail, manaCurve);
  return t !== null && t <= EARLY_COMBO_BY_TURN;
}

// "Could function at a cEDH level": separate from the bracket. Since Dec 14, 2026 Bracket 5 is read from the cards
// (mass land denial, more than six Game Changers or more than three Permanent Fast Mana), and Wizards expects a
// Bracket 5 deck to hold its own in a cEDH pod; this flag only says the deck's numbers sit in the range of the 20 competitive lists in the
// reference set. Fitted Oct 12, 2026: true for 18 of 20 cEDH lists, 10 of 36 tuned decks and 0 of 153 precons.
// Re-checked Nov 28, 2026 on the re-sourced reference decks (055): 19 of 20 cEDH lists (not Etali), 11 of 36
// tuned decks and 0 of 168 precons; unchanged by the opening-hand terms (057).
// Re-fitted Dec 26, 2026 for the reworked axes (127), Power 9.5 -> 9.0: 19 of 20 cEDH lists (not Etali), 8 of 38
// tuned decks and 0 of 172 precons (before: 18, 15 and 0).
export const CEDH_CAPABLE_MIN_SPARK = 8.0,
  CEDH_CAPABLE_MIN_POWER = 9.0,
  CEDH_CAPABLE_MIN_SIGNALS = 5;

export interface BracketResult {
  bracket: string;
  bracketKey: string;
  spirit: SpiritBand;
  reasoning: (string | null)[];
  note: string | null;
  cedhCapable?: boolean;
  cedhNote?: string | null;
}

export function detectBracket(agg: DeckAnalysis, commandSpark: number): BracketResult {
  const r: BracketResult = detectBracketCore(agg, commandSpark);
  const power = scorePowerLevel(agg);
  const sig = r.spirit && r.spirit.signals ? r.spirit.signals.length : 0;
  r.cedhCapable =
    commandSpark >= CEDH_CAPABLE_MIN_SPARK &&
    power >= CEDH_CAPABLE_MIN_POWER &&
    sig >= CEDH_CAPABLE_MIN_SIGNALS;
  const numbers = `Command Spark ${commandSpark.toFixed(1)}, Power Level ${power.toFixed(1)}, ${sig} tuning signals`;
  r.cedhNote = !r.cedhCapable
    ? null
    : r.bracketKey === "5"
      ? `Its numbers (${numbers}) sit in the range of the competitive tournament lists PodMates compares against, so it should hold its own in a cEDH pod, as Wizards expects of Bracket 5.`
      : `Its numbers (${numbers}) sit in the range of the competitive tournament lists PodMates compares against, even though its cards stay inside Bracket ${r.bracketKey} limits. Wizards expects Bracket 5 decks to hold their own in a cEDH pod, so if this deck is built to win as fast as it can, call it Bracket 5 at the table.`;
  return r;
}

/** The deck's Game Changers that are in the Permanent Fast Mana category. */
export function fastManaGameChangers(gameChangers: readonly string[]): string[] {
  return [...new Set(gameChangers)].filter((n) => PERMANENT_FAST_MANA.has(n));
}

const BRACKET_NAMES: Readonly<Record<string, string>> = {
  "1-2": "1–2 (Exhibition / Battlecruiser)",
  "3": "3 (Clash)",
  "4": "4 (High-Power)",
  "5": "5 (Unlimited)",
};

/** The display name of a bracket key ("1-2", "3", "4" or "5"). */
export function bracketName(key: string): string {
  return BRACKET_NAMES[key] || key;
}

export function detectBracketCore(agg: DeckAnalysis, commandSpark: number): BracketResult {
  const gameChangers = [...new Set(agg.gameChangers)];
  const gcCount = gameChangers.length;
  const fastMana = fastManaGameChangers(gameChangers);
  const mld = agg.mld || 0;
  // Every two-card combo counts (Bracket 4 at least), however fast: the Dec 2026 update removed Bracket 3's
  // "not before turn six" allowance. Two-card infinite loops that win nothing by themselves count too: Wizards
  // bars every two-card combo below Bracket 4, and PodMates reads a loop as one (ADR 0010). Combos of three or
  // more cards have no bracket limit; they still feed the Spirit Band.
  const comboDetails = agg.detectedComboDetails || [];
  const manaCurve = computeManaCurve(agg);
  const twoCard: string[] = [],
    multiPiece: string[] = [];
  comboDetails.forEach((c, i) => {
    const name = agg.detectedCombos[i] as string;
    if (c.pieceCount === 2 && c.bracketRelevant !== false) {
      const turn = earliestComboTurn(c, manaCurve);
      const speed = turn === null ? "not before turn ten" : `about turn ${turn}`;
      twoCard.push(`${name} (${c.winsAlone === false ? "needs a payoff, " : ""}${speed})`);
    } else if (c.pieceCount >= 3) multiPiece.push(name);
  });
  (agg.infiniteLoopTwoCard || []).forEach((l) =>
    twoCard.push(`${l.name} (an infinite loop that wins nothing by itself)`),
  );
  const spirit = detectSpiritBand(agg, commandSpark);
  const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

  const gcLine = gcCount
    ? `Contains ${gcCount} ${plural(gcCount, "Game Changer", "Game Changers")}: ${gameChangers.join(", ")}.`
    : null;
  const fastManaLine = fastMana.length
    ? `${fastMana.length} of them ${plural(fastMana.length, "is", "are")} Permanent Fast Mana (${fastMana.join(", ")}).`
    : null;
  const twoCardLine = twoCard.length
    ? `Contains ${twoCard.length} two-card ${plural(twoCard.length, "combo", "combos")}: ${twoCard.join("; ")}.`
    : null;
  // Extra turns count only when they can chain (116): Final Fortune-style cards lose at the end of their turn.
  const extraTurnVerdict = readExtraTurnVerdict(agg, B3_MAX_EXTRA_TURN_CARDS);
  const extraTurnLine = extraTurnVerdict.lines.length ? extraTurnVerdict.lines.join(" ") : null;
  const multiPieceLine = multiPiece.length
    ? `Also contains ${multiPiece.length} combo ${plural(multiPiece.length, "line", "lines")} of three or more cards (${multiPiece.join("; ")}); the brackets set no limit on these, but see the Spirit Band.`
    : null;
  const result = (key: string, reasoning: (string | null)[], note: string | null) => ({
    bracket: bracketName(key),
    bracketKey: key,
    spirit,
    reasoning: reasoning.filter(Boolean),
    note,
  });

  if (mld > 0 || gcCount > B4_MAX_GAME_CHANGERS || fastMana.length > B4_MAX_FAST_MANA) {
    return result(
      "5",
      [
        mld > 0
          ? `Contains mass land denial (${mld} ${plural(mld, "card", "cards")}), which only Bracket 5 allows.`
          : null,
        gcCount > B4_MAX_GAME_CHANGERS
          ? `Contains ${gcCount} Game Changers, over the Bracket 4 limit of ${B4_MAX_GAME_CHANGERS}: ${gameChangers.join(", ")}.`
          : gcLine,
        fastMana.length > B4_MAX_FAST_MANA
          ? `${fastMana.length} of them are Permanent Fast Mana, over the Bracket 4 limit of ${B4_MAX_FAST_MANA} (${fastMana.join(", ")}).`
          : fastManaLine,
        twoCardLine,
        multiPieceLine,
      ],
      "Bracket 5 (Unlimited) has no limits and includes cEDH, but is not only cEDH: a deck lands here by its cards alone.",
    );
  }

  const b4 = {
    gc: gcCount > B3_MAX_GAME_CHANGERS,
    fastMana: fastMana.length > 0,
    twoCard: twoCard.length > 0,
    extraTurns: extraTurnVerdict.overLimit,
  };
  if (b4.gc || b4.fastMana || b4.twoCard || b4.extraTurns) {
    return result(
      "4",
      [
        b4.gc
          ? `Contains ${gcCount} Game Changers, over the Bracket 3 limit of ${B3_MAX_GAME_CHANGERS} (Bracket 4 allows up to ${B4_MAX_GAME_CHANGERS}): ${gameChangers.join(", ")}.`
          : gcLine,
        b4.fastMana
          ? `${fastMana.length} ${plural(fastMana.length, "is", "are")} Permanent Fast Mana (${fastMana.join(", ")}): none are allowed in Bracket 3, up to ${B4_MAX_FAST_MANA} in Bracket 4.`
          : null,
        b4.twoCard
          ? `${twoCardLine} Brackets 1–3 allow no two-card combos at all; Bracket 4 allows them.`
          : null,
        extraTurnLine,
        multiPieceLine,
      ],
      "Wizards expects Bracket 4 games to last at least five turns. A deck built to win faster than that, or to compete in cEDH pods, belongs in Bracket 5 whatever its cards.",
    );
  }

  if (gcCount > 0) {
    return result(
      "3",
      [
        gcLine,
        extraTurnLine,
        multiPieceLine,
        !extraTurnLine && !multiPieceLine
          ? "No Permanent Fast Mana, two-card combos, extra-turn chains or mass land denial detected."
          : null,
      ],
      null,
    );
  }

  return result(
    "1-2",
    [
      "No Game Changers, two-card combos, mass land denial or extra-turn chains detected.",
      extraTurnLine,
      multiPieceLine,
    ],
    "Brackets 1 (Exhibition) and 2 (Battlecruiser) share every card rule and differ only in intent: Exhibition decks put a theme first, Battlecruiser decks a strategy. See Deck Craft in the Table Vibe box for a finer read.",
  );
}
