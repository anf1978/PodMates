// Infinite mana + mana sink lines (090). An infinite-mana line only warps the game; it wins when the
// deck also holds a repeatable, mana-only ability that deals damage or drains life (Kumano, Vindictive
// Warden, Niv-Mizzet Dracogenius). Spellbook lists those as template combos, which the snapshot leaves
// out, so this step reads the deck's own rules text, as combo-payoffs.ts does for creature loops.
// 094 adds two more sinks: a mana-only "target player draws a card" (Kenrith), which decks out every
// opponent, and a mana-only +1/+1 counter on a creature that removes its counters to deal damage
// (Walking Ballista).
import type { CardRecord } from "../cards/tuple.ts";
import { comboDisplayWin, comboKind } from "./combo-outcomes.ts";
import { describeCombo } from "./combos.ts";
import type { DeckAnalysis } from "./analyze-tallies.ts";
import type { ComboDetail } from "./types.ts";

/** Most infinite mana + sink lines added to one deck. */
export const MANA_SINK_MAX_LINES = 2;

// "{cost}: effect" where the cost is mana only: no {T}/{Q}, no sacrifice or other extra cost.
const ACTIVATED_RE = /^((?:\{[0-9XWUBRGCS/P]+\})+): ([^\n]*)$/gm;
const HIT_RE =
  /deals? (?:\d+|x) damage to (?:any target|each opponent|target (?:player|opponent))|(?:each opponent|target (?:player|opponent)) loses (?:\d+|x) life/i;
const LIMITED_RE =
  /activate (?:only|no more)|sacrifice this|next time|flip a coin|when its power|exile this/i;
// An opponent draws: repeated without end, they draw from an empty library and lose (094).
const OPPONENT_DRAWS_RE =
  /^(?:target (?:player|opponent)|each opponent) draws? (?:a card|\d+ cards|x cards)\.?$/i;
// Walking Ballista: mana buys +1/+1 counters, which another ability turns into damage (094).
const COUNTER_ON_SELF_RE = /^put a \+1\/\+1 counter on (?:this creature|it|~)\.?$/i;
const COUNTER_TO_DAMAGE_RE =
  /^remove a \+1\/\+1 counter from (?:this creature|it): (?:it|this creature) deals \d+ damage to (?:any target|each opponent|target (?:player|opponent))/im;

/** What an infinite amount of mana does through a sink. */
export type ManaSinkKind = "damage" | "deckout";

/** The colours an infinite-mana line can pay with: "" = colorless only, null = any colour. */
function manaColours(outcome: string): string | null {
  const o = outcome.toLowerCase();
  if (/colorless/.test(o)) return "";
  const one = /infinite (white|blue|black|red|green) mana/.exec(o);
  if (one) return { white: "W", blue: "U", black: "B", red: "R", green: "G" }[one[1]!]!;
  return null;
}

/** The mana-only activated ability of `card` that turns mana into a win (damage, drain, an opponent
 * drawing from an empty library, or counters that deal damage) and that `colours` can pay for. */
export function manaSink(
  card: Pick<CardRecord, "o">,
  colours: string | null,
): { cost: string; kind: ManaSinkKind } | null {
  const text = String(card.o || "");
  const counterDamage = COUNTER_TO_DAMAGE_RE.test(text);
  for (const m of text.matchAll(ACTIVATED_RE)) {
    const cost = m[1]!,
      effect = m[2]!;
    if (LIMITED_RE.test(effect)) continue;
    const kind: ManaSinkKind | null =
      HIT_RE.test(effect) || (counterDamage && COUNTER_ON_SELF_RE.test(effect.trim()))
        ? "damage"
        : OPPONENT_DRAWS_RE.test(effect.trim())
          ? "deckout"
          : null;
    if (!kind) continue;
    const pips = (cost.match(/\{[WUBRGP/]+\}/g) || []).join("");
    if (
      colours !== null &&
      /[WUBRG]/.test(pips.replace(new RegExp(`[${colours || "-"}]`, "g"), ""))
    )
      continue; // needs a colour the loop cannot make
    return { cost, kind };
  }
  return null;
}

/** The cost of `card`'s mana sink (see `manaSink`), or null. */
export function manaSinkCost(card: Pick<CardRecord, "o">, colours: string | null): string | null {
  return manaSink(card, colours)?.cost ?? null;
}

const SINK_OUTCOME: Record<ManaSinkKind | "both", string> = {
  damage: "infinite damage from a mana sink",
  deckout: "deck-out win: each opponent draws from an empty library",
  both: "infinite damage or a deck-out win from a mana sink",
};

/** Adds a winning line for an infinite-mana line whose mana sink is already in the deck. */
export function detectManaSinks(
  agg: DeckAnalysis,
  deck: {
    namesInDeck: ReadonlySet<string>;
    nameToCard: ReadonlyMap<string, CardRecord>;
    commanders: readonly string[];
  },
  support: number,
): void {
  const { namesInDeck, nameToCard, commanders } = deck;
  const used: string[][] = [];
  const lines = agg.detectedComboDetails.filter(
    (d) =>
      d.source !== "payoff" &&
      comboKind(d.outcome) === "mana" &&
      !/opponent|all players|each player/i.test(d.outcome || "") &&
      !comboDisplayWin(d.outcome, false),
  );
  for (const line of lines) {
    if (used.length >= MANA_SINK_MAX_LINES) return;
    // One plan per engine: a mana line sharing a card with one already paid off is the same engine.
    if (used.some((u) => u.some((n) => line.matchedNames.includes(n)))) continue;
    const colours = manaColours(line.outcome || "");
    const pieces = new Set(line.cards.flatMap((slot) => slot.split(" / ")));
    const kinds = new Map<string, ManaSinkKind>();
    for (const n of namesInDeck) {
      const card = nameToCard.get(n);
      const sink = !pieces.has(n) && card ? manaSink(card, colours) : null;
      if (sink) kinds.set(n, sink.kind);
    }
    if (!kinds.size) continue;
    // Every sink in one slot, the commander first (it is always there), then by name.
    const sinks = [...kinds.keys()].sort(
      (a, b) => Number(commanders.includes(b)) - Number(commanders.includes(a)) || (a < b ? -1 : 1),
    );
    const found = new Set(kinds.values());
    const outcome =
      found.size > 1 ? SINK_OUTCOME.both : SINK_OUTCOME[[...found][0] as ManaSinkKind];
    const slots = [...line.cards.map((slot) => slot.split(" / ")), sinks];
    const matchedNames = [...line.matchedNames, sinks[0] as string];
    const pieceCosts = matchedNames.map((n) => (nameToCard.get(n) || { m: 0 }).m || 0);
    const commanderPiece = slots.some((slot) => slot.some((n) => commanders.includes(n)));
    const redundancy = slots.reduce((sum, slot) => sum + slot.length - 1, 0);
    const weight = matchedNames.length >= 4 ? 0.85 : 1;
    const detail: ComboDetail = {
      cards: slots.map((slot) => slot.join(" / ")),
      outcome,
      infinite: true,
      bracketRelevant: true,
      winsAlone: comboDisplayWin(outcome, false),
      commanderPiece,
      redundancy,
      reliability:
        weight + (commanderPiece ? 0.5 : 0) + (Math.min(redundancy * 0.15, 0.3) + support) * weight,
      totalCastCost: pieceCosts.reduce((a, b) => a + b, 0),
      pieceCosts,
      pieceCount: matchedNames.length,
      matchedNames,
      source: "payoff",
    };
    agg.detectedCombos.push(describeCombo({ s: slots, o: outcome, t: "infinite_combo" }));
    agg.detectedComboDetails.push(detail);
    used.push(line.matchedNames);
  }
}

/** A line that makes infinite mana nothing in the deck can spend counts for this share of its
 * reliability (098): the mana casts the rest of the hand, but does not win. */
export const STRANDED_MANA_FACTOR = 0.5;

/** Marks infinite-mana lines that no mana sink in the deck turns into a win (098), and cuts their
 * reliability to `STRANDED_MANA_FACTOR`. Runs after detectManaSinks. */
export function markStrandedMana(agg: Pick<DeckAnalysis, "detectedComboDetails">): void {
  const paid = agg.detectedComboDetails.filter((d) => d.source === "payoff");
  for (const d of agg.detectedComboDetails) {
    if (d.source === "payoff" || d.winsAlone || comboKind(d.outcome) !== "mana") continue;
    if (paid.some((p) => d.matchedNames.every((n) => p.matchedNames.includes(n)))) continue;
    d.stranded = true;
    d.reliability *= STRANDED_MANA_FACTOR;
  }
}
