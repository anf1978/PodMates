// Loop + payoff lines. An infinite creature loop (Kiki-Jiki + Felidar Guardian: endless hasty
// tokens) wins nothing alone, and Commander Spellbook rarely lists it with the payoffs a deck
// actually runs. This step reads the deck's own cards for a "whenever a creature enters / dies,
// damage or life loss" payoff and, when one is there, adds the three-card line that wins.
import { CREATURE_LOOPS } from "../data/combos.ts";
import type { CardRecord } from "../cards/tuple.ts";
import { comboDisplayWin } from "./combo-outcomes.ts";
import { comboSlotsMatch, describeCombo } from "./combos.ts";
import type { DeckAnalysis } from "./analyze-tallies.ts";
import type { ComboDetail } from "./types.ts";

/** Most loop + payoff lines added to one deck, so overlapping loops cannot run away with the scores. */
export const PAYOFF_MAX_LINES = 3;

// The loop's result says creatures keep entering (or dying) under your control.
const ENTER_LOOP_RE =
  /\b(?:creature tokens?(?! for opponents)|creature etb|tokens with haste|^infinite tokens$)/i;
const DEATH_LOOP_RE = /\bdeath triggers\b/i;
const TOKEN_LOOP_RE = /\btokens?\b/i;
// A loop piece whose tokens are sacrificed at the end step: every one of them then dies.
const SAC_AT_END_RE =
  /sacrifice (?:it|them|that token|those tokens) at the beginning of the next end step/i;

// "Whenever [this creature or] a/another creature [or artifact] [you control] enters / dies, …"
const TRIGGER = String.raw`whenever (?:[^.,]{1,40} or )?(?:a|another) creature(?: or artifact)?(?: you control)?`;
const ENTERS_RE = new RegExp(
  TRIGGER + String.raw` enters(?: the battlefield)?(?: under your control)?,([^.]*)`,
  "i",
);
const DIES_RE = new RegExp(TRIGGER + String.raw` dies,([^.]*)`, "i");
// What the trigger does: fixed damage or life loss to opponents, or damage equal to the creature's power.
const FIXED_HIT_RE =
  /deals? (?:\d+|x) damage to (?:each opponent|any target|target (?:player|opponent))|(?:each opponent|target (?:player|opponent)) loses (?:\d+|x) life/i;
const POWER_HIT_RE =
  /deals? damage equal to (?:that creature's|its) power to (?:each opponent|any target|target (?:player|opponent))/i;

type Event = "enter" | "die";

interface Loop {
  cards: string[];
  label: string;
}

/** True when `card` turns each creature entering (or dying) into damage or life loss for an opponent. */
export function isCreaturePayoff(
  card: Pick<CardRecord, "o">,
  event: Event,
  loopPowerOk: boolean,
): boolean {
  const text = String(card.o || "").replace(/\n/g, " ");
  const m = (event === "enter" ? ENTERS_RE : DIES_RE).exec(text);
  if (!m || /nontoken/i.test(m[0])) return false;
  const effect = m[1] || "";
  if (/\bpay\b|\{/i.test(effect)) return false; // costs mana every time: not free with the loop
  return FIXED_HIT_RE.test(effect) || (loopPowerOk && POWER_HIT_RE.test(effect));
}

function loopsInDeck(agg: DeckAnalysis, namesInDeck: ReadonlySet<string>): Loop[] {
  const out: Loop[] = [];
  const seen = new Set<string>();
  const add = (cards: string[], label: string) => {
    const key = cards.slice().sort().join("|");
    if (cards.length < 2 || seen.has(key)) return;
    seen.add(key);
    out.push({ cards, label });
  };
  // Lines already detected whose result needs a payoff (curated or Spellbook), then the
  // Spellbook two-card value loops, then the curated loops above.
  for (const d of agg.detectedComboDetails) {
    if (d.source === "payoff" || comboDisplayWin(d.outcome, false)) continue;
    add(d.matchedNames, d.outcome || "");
  }
  for (const l of agg.infiniteLoopTwoCard || []) add(l.cards, l.name);
  for (const combo of CREATURE_LOOPS) {
    if (!comboSlotsMatch(namesInDeck, combo)) continue;
    const cards = combo.s.map((slot) => slot.find((n) => namesInDeck.has(n)) as string);
    add(cards, combo.o || "");
  }
  return out;
}

function power(card: CardRecord | undefined): number {
  const p = parseInt(String((card && card.pw) || ""), 10);
  return Number.isFinite(p) ? p : 0;
}

/** Adds a winning line for each infinite creature loop whose payoff is already in the deck. */
export function detectLoopPayoffs(
  agg: DeckAnalysis,
  deck: {
    namesInDeck: ReadonlySet<string>;
    nameToCard: ReadonlyMap<string, CardRecord>;
    commanders: readonly string[];
  },
  support: number,
): void {
  const { namesInDeck, nameToCard, commanders } = deck;
  const existing = agg.detectedComboDetails.map((d) => d.matchedNames);
  const added: { cards: string[] }[] = [];
  for (const loop of loopsInDeck(agg, namesInDeck)) {
    const label = loop.label;
    const events: Event[] = [];
    if (ENTER_LOOP_RE.test(label)) events.push("enter");
    if (
      DEATH_LOOP_RE.test(label) ||
      (TOKEN_LOOP_RE.test(label) &&
        loop.cards.some((n) => SAC_AT_END_RE.test((nameToCard.get(n) || { o: "" }).o)))
    )
      events.push("die");
    if (!events.length) continue;
    // Damage equal to the entering creature's power: every creature in the loop must hit for 1+.
    const loopCreatures = loop.cards
      .map((n) => nameToCard.get(n))
      .filter((c): c is CardRecord => !!c && /\bCreature\b/.test(c.t));
    const powerOk = loopCreatures.length > 0 && loopCreatures.every((c) => power(c) >= 1);
    for (const event of events) {
      if (added.length >= PAYOFF_MAX_LINES) return;
      // One line per plan: a loop sharing a card with one already paid off is the same plan, and a
      // loop gets one line (damage as creatures enter when the deck has that payoff, else the drain).
      if (added.some((a) => a.cards.some((n) => loop.cards.includes(n)))) break;
      const payoffs = [...namesInDeck]
        .filter((n) => !loop.cards.includes(n))
        .filter((n) => {
          const card = nameToCard.get(n);
          return !!card && isCreaturePayoff(card, event, powerOk);
        })
        // Skip a payoff that a detected line already pairs with this loop (a Spellbook 3-card line).
        .filter(
          (n) => !existing.some((m) => m.includes(n) && loop.cards.every((c) => m.includes(c))),
        )
        .sort();
      if (!payoffs.length) continue;
      const outcome =
        event === "enter"
          ? "infinite damage as each creature enters"
          : DEATH_LOOP_RE.test(label)
            ? "infinite life loss as each creature dies"
            : "infinite life loss when the tokens are sacrificed at the end step";
      const combo = {
        s: [...loop.cards.map((n) => [n]), payoffs],
        o: outcome,
        t: "infinite_combo",
      };
      const matchedNames = [...loop.cards, payoffs[0] as string];
      const pieceCosts = matchedNames.map((n) => (nameToCard.get(n) || { m: 0 }).m || 0);
      const commanderPiece = combo.s.some((slot) => slot.some((n) => commanders.includes(n)));
      const redundancy = payoffs.length - 1;
      const detail: ComboDetail = {
        cards: combo.s.map((slot) => slot.join(" / ")),
        outcome,
        infinite: true,
        bracketRelevant: true,
        winsAlone: comboDisplayWin(outcome, false),
        commanderPiece,
        redundancy,
        reliability: 1.0 + (commanderPiece ? 0.5 : 0) + Math.min(redundancy * 0.15, 0.3) + support,
        totalCastCost: pieceCosts.reduce((a, b) => a + b, 0),
        pieceCosts,
        pieceCount: matchedNames.length,
        matchedNames,
        source: "payoff",
      };
      agg.detectedCombos.push(describeCombo(combo));
      agg.detectedComboDetails.push(detail);
      added.push({ cards: loop.cards });
    }
  }
}
