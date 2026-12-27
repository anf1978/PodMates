// The Combos section of Key Pieces & Combos: every detected line with its result, how it works,
// the cards and the bracket effect, then two-card loops and one-card-away lines. Display only.
// Card pictures are filled into each `.kp-thumbs` box afterwards (see key-pieces.ts).

import { earliestComboTurn } from "../../../engine/brackets.ts";
import { comboDisplayWin } from "../../../engine/combo-outcomes.ts";
import type {
  ManaCurvePoint,
  NearMissGroup,
  SetupNeed,
  TwoCardLoop,
} from "../../../engine/types.ts";
import { cardNameLink } from "../../../ui/card-name.ts";
import { html, nothing } from "../../../ui/html.ts";
import type { TemplateResult } from "../../../ui/html.ts";
import { comboStepsFor } from "./combo-steps.ts";
import {
  comboBracketLine,
  comboHow,
  comboMergedItems,
  comboNiceOutcome,
  type ComboAgg,
  type ComboRow,
} from "./combo-text.ts";

export interface CombosAgg extends ComboAgg {
  commanders?: string[];
  infiniteLoopTwoCard?: TwoCardLoop[];
  /** Every card in the deck (banned cards left out): which either-or alternatives it holds. */
  deckCardNames?: string[];
  comboNear?: NearMissGroup[];
  spellbookMatched?: number;
}

/** What the section reads from the page besides the analysis. */
export interface ComboPorts {
  /** Type line and mana value of a combo piece, or null when the card is unknown. */
  comboCard(name: string): { t?: string; m?: number } | null;
  /** The Spellbook snapshot date, when the snapshot loaded. */
  spellbookDate(): string | null | undefined;
  /** The deck's mana curve, or null when it cannot be computed. */
  manaCurve(): readonly ManaCurvePoint[] | null;
}

type TagKind = "win" | "warp" | "plain";

function comboTag(text: string, kind: TagKind): TemplateResult {
  // prettier-ignore
  return html`<span data-contrast-review=${kind === "warp" ? "combo-warp" : nothing} class=${"kp-tag kp-tag-" + kind}>${text}</span>`;
}

function comboChips(
  names: readonly string[],
  cmdrs: readonly string[],
  missing?: string,
  missingIsPiece = false,
): TemplateResult[] {
  const chip = (n: string, miss: boolean) =>
    // prettier-ignore
    html`<span class=${miss ? "kp-chip kp-chip-miss" : "kp-chip kp-chip-have"}>${miss ? html`<span class="kp-plus">+ </span>` : nothing}${miss && missingIsPiece ? fillInName(n) : cardNameLink(n)}${cmdrs.includes(n) ? html` <span class="kp-star" title="Your commander">★</span>` : nothing}</span>`;
  return names.map((n) => chip(n, false)).concat(missing ? [chip(missing, true)] : []);
}

/** A Spellbook fill-in piece ("Persist Creature"): any card of that kind works (097). */
function fillInName(piece: string): TemplateResult {
  return html`<span class="kp-fill-in">${"any " + piece}</span>`;
}

/** Facts only: type line and mana value, read from the card data. */
function comboRole(ports: ComboPorts, name: string, isCmdr: boolean): string {
  const c = ports.comboCard(name);
  const bits: string[] = [];
  if (isCmdr) bits.push("Your commander");
  if (c) {
    if (c.t) bits.push(c.t);
    bits.push("MV " + (c.m || 0));
  }
  return bits.join(" · ");
}

function comboDetailsBlock(
  ports: ComboPorts,
  cards: readonly string[],
  outcome: string | null | undefined,
  win: boolean,
  cmdrs: readonly string[],
  extra: TemplateResult | typeof nothing,
): TemplateResult {
  const steps = comboStepsFor(cards);
  // prettier-ignore
  const roles = cards.map((n) => html`<div class="kp-role">${cardNameLink(n)} <span class="kp-soft">${"– " + comboRole(ports, n, cmdrs.includes(n))}</span></div>`);
  // prettier-ignore
  return html`<div class="kp-how">
    <div class="kp-how-label">How it works</div>
    <div class="kp-how-text">${steps || comboHow(outcome, win)}</div>
    ${steps ? "" : html`<div class="kp-how-general">General description for this kind of line. Read each card for exact costs and timing.</div>`}
    <div class="kp-how-label kp-how-cards">The cards</div>${roles}${extra}</div>`;
}

interface SlotAlternatives {
  /** The card pictured for this slot. */
  piece: string;
  /** The deck's other cards that fill the same slot. */
  others: string[];
  payoff: boolean;
  /** The Spellbook fill-in piece this slot is, when it is one (097). */
  fillIn: string | null;
}

/** Either-or slots the deck fills more than one way: a curated slot's alternatives that are in
 * the deck, and every payoff of a loop + payoff line (the engine lists only deck cards there). */
function slotAlternatives(
  d: ComboRow,
  shown: readonly string[],
  deckNames: ReadonlySet<string>,
): SlotAlternatives[] {
  const payoff = d.source === "payoff";
  if (!d.matchedNames || !d.matchedNames.length) return [];
  return d.cards
    .map((slot, i) => {
      const names = slot.split(" / ");
      const piece = shown[i] ?? names[0] ?? "";
      const inDeck = payoff ? names : names.filter((n) => deckNames.has(n));
      return {
        piece,
        others: inDeck.filter((n) => !shown.includes(n)),
        payoff: payoff && i === d.cards.length - 1,
        fillIn: d.fillIns?.[i] ?? null,
      };
    })
    .filter((s) => s.others.length > 0 || s.fillIn);
}

function alternativesRow(s: SlotAlternatives, cmdrs: readonly string[]): TemplateResult {
  const n = s.others.length;
  if (s.fillIn)
    // prettier-ignore
    return html`<div class="kp-alts kp-alts-fill-in">${cardNameLink(s.piece)}<span class="kp-soft"> fills the piece </span>${fillInName(s.fillIn)}<span class="kp-soft">${n ? ". Also in your deck:" : "."}</span> ${comboChips(s.others, cmdrs)}</div>`;
  if (s.payoff)
    // prettier-ignore
    return html`<div class="kp-alts"><span class="kp-soft">${n === 1 ? "Another payoff in your deck works with this loop:" : `${n} more payoffs in your deck work with this loop:`}</span> ${comboChips(s.others, cmdrs)}</div>`;
  // prettier-ignore
  return html`<div class="kp-alts"><span class="kp-soft">Also in your deck in place of </span>${cardNameLink(s.piece)}<span class="kp-soft">:</span> ${comboChips(s.others, cmdrs)}</div>`;
}

/** Under a line whose infinite mana nothing in the deck spends (098). */
export const STRANDED_NOTE =
  "Nothing in your deck spends this mana yet, so it counts for half. A card with a mana-only ability that deals damage, drains life or makes an opponent draw would turn it into a win.";

/** Shown cards per setup need before "and N more". */
const NEED_CARDS_SHOWN = 4;

/** One setup need of a line (099): what in the deck meets it, or that nothing does. */
export function setupNeedText(n: SetupNeed): string {
  const what = "Needs a way to " + n.need;
  if (n.cards === null) return what + ". PodMates does not check this one yet.";
  if (!n.cards.length)
    return what + ": nothing in your deck does this yet, so the line counts for half.";
  const shown = n.cards.slice(0, NEED_CARDS_SHOWN).join(", ");
  const more = n.cards.length - NEED_CARDS_SHOWN;
  return what + ": " + shown + (more > 0 ? ` and ${more} more` : "") + " in your deck.";
}

const needUnmet = (n: SetupNeed) => n.cards !== null && !n.cards.length;

function comboBlock(
  ports: ComboPorts,
  d: ComboRow,
  text: string | undefined,
  turn: number | null,
  agg: CombosAgg,
): TemplateResult {
  const cards = d.matchedNames && d.matchedNames.length ? d.matchedNames : d.cards;
  const cmdrs = cards.filter((n) => (agg.commanders || []).includes(n));
  const win = d.comboClass !== "warp";
  const outcome = d.outcome || (String(text).match(/\(([^)]*)\)\s*$/) || [])[1] || null;
  const alternatives = slotAlternatives(d, cards, new Set(agg.deckCardNames || []));
  const extra = turn
    ? html`<div class="kp-turn">
        ${`If you drew them all, the pieces could be out by about turn ${turn}.`}
      </div>`
    : nothing;
  // prettier-ignore
  return html`<div class=${win ? "kp-combo kp-combo-win" : "kp-combo kp-combo-warp"}>
    <div>${comboTag(win ? "Wins" : "Warps", win ? "win" : "warp")}${comboTag(cards.length + " cards", "plain")}${d.infinite ? comboTag("Infinite", "plain") : nothing}</div>
    <div class="kp-thumbs" data-names=${JSON.stringify(cards)}></div>
    <div class="kp-result"><span class="kp-soft">Result:</span> <strong>${comboNiceOutcome(outcome)}</strong></div>
    ${alternatives.map((s) => alternativesRow(s, agg.commanders || []))}
    ${d.stranded ? html`<div class="kp-stranded">${STRANDED_NOTE}</div>` : nothing}
    ${(d.setupNeeds || []).map((n) => html`<div class="kp-need${needUnmet(n) ? " kp-need-unmet" : ""}">${setupNeedText(n)}</div>`)}
    ${comboDetailsBlock(ports, cards, outcome, win, cmdrs, extra)}
    <div class="kp-bracket">${comboBracketLine(d, turn)}</div>
  </div>`;
}

/** A loop's result, read from its name ("A + B (result)"). */
function loopWhat(l: TwoCardLoop): string {
  return l.name
    .replace(/^.*? \+ .*? \(/, "")
    .replace(/\)$/, "")
    .replace(/^./, (c) => c.toUpperCase());
}

interface LoopGroup {
  hub: string;
  loops: { partner: string; loop: TwoCardLoop }[];
}

/** Loops sharing a card become one group around it (Felidar Guardian with Kiki-Jiki, Saheeli Rai, …),
 * the most-shared card first; a loop that shares nothing stays on its own (089). */
export function groupLoops(loops: readonly TwoCardLoop[]): (LoopGroup | TwoCardLoop)[] {
  const left = [...loops];
  const out: (LoopGroup | TwoCardLoop)[] = [];
  for (;;) {
    const counts = new Map<string, number>();
    for (const l of left) for (const n of new Set(l.cards)) counts.set(n, (counts.get(n) || 0) + 1);
    let hub = "";
    let best = 1;
    counts.forEach((c, n) => {
      if (c > best) [hub, best] = [n, c];
    });
    if (!hub) break;
    const mine = left.filter((l) => l.cards.includes(hub));
    out.push({
      hub,
      loops: mine.map((loop) => ({ partner: loop.cards.find((n) => n !== hub) || hub, loop })),
    });
    for (const l of mine) left.splice(left.indexOf(l), 1);
  }
  return [...out, ...left];
}

const LOOP_BRACKET =
  "Bracket effect: a two-card infinite loop counts as a two-card combo, so the deck is Bracket 4 at least, even though this loop wins nothing by itself. It is not scored.";

function loopGroupBlock(g: LoopGroup, commanders: readonly string[]): TemplateResult {
  const partners = g.loops.map((x) => x.partner);
  // prettier-ignore
  const rows = g.loops.map((x) => html`<div class="kp-loop-partner">${comboChips([x.partner], commanders)} <span class="kp-soft">${"– " + loopWhat(x.loop).toLowerCase()}</span></div>`);
  // prettier-ignore
  return html`<div class="kp-combo kp-combo-loop">
    <div>${comboTag("Loop", "plain")}${comboTag("2 cards", "plain")}${comboTag("Infinite", "plain")}${comboTag(partners.length + " partners", "plain")}</div>
    <div class="kp-thumbs" data-names=${JSON.stringify([g.hub, ...partners])}></div>
    <div class="kp-loop-chips">${comboChips([g.hub], commanders)}</div>
    <div class="kp-loop-what">${`${g.hub} loops with any one of these ${partners.length} cards in your deck, so losing one partner does not stop it:`}</div>
    ${rows}
    <div class="kp-loop-what kp-soft">Each is a loop that wins nothing by itself.</div>
    <div class="kp-bracket">${LOOP_BRACKET}</div>
  </div>`;
}

function loopBlock(l: TwoCardLoop | LoopGroup, commanders: readonly string[]): TemplateResult {
  if ("hub" in l) return loopGroupBlock(l, commanders);
  const what = loopWhat(l);
  // prettier-ignore
  return html`<div class="kp-combo kp-combo-loop">
    <div>${comboTag("Loop", "plain")}${comboTag("2 cards", "plain")}${comboTag("Infinite", "plain")}</div>
    <div class="kp-thumbs" data-names=${JSON.stringify(l.cards)}></div>
    <div class="kp-loop-chips">${comboChips(l.cards, commanders)}</div>
    <div class="kp-loop-what">${what} <span class="kp-soft">(a loop that wins nothing by itself)</span></div>
    <div class="kp-bracket">${LOOP_BRACKET}</div>
  </div>`;
}

function nearGroups(ports: ComboPorts, near: NearMissGroup[], agg: CombosAgg): TemplateResult[] {
  const cmdrs = agg.commanders || [];
  return near.map((g) => {
    const completes = `completes ${g.count} line${g.count === 1 ? "" : "s"}`;
    const meta = g.fillIn
      ? `${g.fillIn.choices} card${g.fillIn.choices === 1 ? "" : "s"} in your colours fit · ${completes}`
      : `MV ${g.mv} · ${completes}`;
    const piece = g.fillIn ? (g.fillIn.examples[0] ?? g.missing) : g.missing;
    const lines = g.lines.map((l) => {
      const win = comboDisplayWin(l.outcome, l.win);
      const held = cmdrs.filter((n) => l.held.includes(n));
      // prettier-ignore
      return html`<details class="kp-near-line"><summary class="kp-near-summary">
          <div>${comboTag(win ? "Wins" : "Warps", win ? "win" : "warp")}${l.inf ? comboTag("Infinite", "plain") : nothing}</div>
          <div class="kp-thumbs kp-near-thumbs" data-names=${JSON.stringify([...l.held, ...(g.fillIn ? [] : [g.missing])])} data-missing=${g.fillIn ? "" : g.missing}></div>
          <div class="kp-near-chips">${comboChips(l.held, cmdrs, g.missing, !!g.fillIn)}</div>
          <div class="kp-near-result"><span class="kp-soft">Result:</span> <strong>${comboNiceOutcome(l.outcome)}</strong> <span class="kp-soft kp-small">· how it works</span></div>
        </summary>${comboDetailsBlock(ports, l.held.concat([piece]), l.outcome, win, held, nothing)}</details>`;
    });
    // prettier-ignore
    return html`<div class="kp-near">
      <div class="kp-near-head"><span class="kp-plus">+ </span><strong>${g.fillIn ? fillInName(g.missing) : cardNameLink(g.missing)}</strong> <span class="kp-soft kp-small">${meta}</span></div>
      ${g.fillIn ? html`<div class="kp-alts kp-alts-fill-in"><span class="kp-soft">For example: </span>${comboChips(g.fillIn.examples, cmdrs)}</div>` : nothing}
      ${lines}
    </div>`;
  });
}

const sub = (txt: string) => html`<div class="kp-sub">${txt}</div>`;

/** The whole Combos section, or null when the deck has no combo, loop or near miss. */
export function combosSection(ports: ComboPorts, agg: CombosAgg): TemplateResult | null {
  const items = comboMergedItems(agg),
    loops = agg.infiniteLoopTwoCard || [];
  const near = agg.comboNear || [];
  if (!items.length && !loops.length && !near.length) return null;
  let curve: readonly ManaCurvePoint[] | null = null;
  try {
    curve = ports.manaCurve();
  } catch {
    curve = null;
  }
  const nWin = items.filter((x) => x.d.comboClass !== "warp").length,
    nWarp = items.length - nWin;
  const sbShown = (agg.detectedComboDetails || []).filter((d) => d.source === "spellbook").length;
  const sbMore = (agg.spellbookMatched || 0) - sbShown;
  const counts =
    (items.length
      ? nWin +
        " win" +
        (nWin === 1 ? "" : "s") +
        (nWarp ? ", " + nWarp + " warp" + (nWarp === 1 ? "" : "s") : "")
      : "none that win or warp") +
    (loops.length ? " · " + loops.length + " two-card loop" + (loops.length === 1 ? "" : "s") : "");
  const date = ports.spellbookDate();
  const footer =
    "From PodMates’ own combo list plus a built-in copy of Commander Spellbook" +
    (date ? " (snapshot of " + String(date).slice(0, 10) + ")" : "") +
    ". Lines that win the game or warp it are listed (infinite damage or mana, extra turns, locks), plus two-card infinite loops for the bracket. An infinite creature loop is also listed as a win with the cards in your deck that turn each creature entering or dying into damage or life loss. A Spellbook line that needs a kind of card (“any persist creature”) counts when your deck holds one, and lists every card in your deck that fits. A line that just adds cards to a smaller combo is not listed again." +
    (sbMore > 0
      ? ` ${sbMore} more line${sbMore === 1 ? "" : "s"} also match${sbMore === 1 ? "es" : ""} this deck but only the ${sbShown} strongest Spellbook line${sbShown === 1 ? " is" : "s are"} scored, so a pile of overlapping combos cannot run away with the numbers.`
      : "");
  const blocks = items.map((x) => {
    let turn: number | null = null;
    try {
      turn = curve ? earliestComboTurn(x.d, curve) : null;
    } catch {
      turn = null;
    }
    return comboBlock(ports, x.d, x.text, turn, agg);
  });
  // prettier-ignore
  return html`<div class="kp-section"><strong class="kp-gold">Combos</strong> <span class="kp-soft kp-count">${counts}</span>
    <div class="kp-legend">${comboTag("Wins", "win")} finishes the game on its own. ${comboTag("Warps", "warp")} breaks the game open but needs a payoff. ${comboTag("Loop", "plain")} repeats forever but wins nothing alone. Tap any card picture to enlarge it.</div>${blocks}${loops.length ? html`${sub("Two-card infinite loops")}${groupLoops(loops).map((l) => loopBlock(l, agg.commanders || []))}` : nothing}${near.length ? html`${sub("One card away")}<div class="kp-near-intro">Add one card and a combo is complete. Inside your commander’s colours and legal to play.</div>${nearGroups(ports, near, agg)}` : nothing}<div class="kp-footer">${footer}</div></div>`;
}
