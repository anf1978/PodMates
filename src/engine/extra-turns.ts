// How a deck chains extra turns (116, 117). The Dec 2026 brackets allow one extra turn below Bracket 4 ("no intent
// to take more than one"; "no way to recur or loop it"), so the question is whether the deck can take a second
// extra turn, not how many cards say "extra turn". A deck chains extra turns when it has:
//   - two or more of its own extra-turn cards that can follow one another (critical mass: Edric, Narset);
//   - one card that gives several extra turns (Time Stretch, Expropriate, Teferi, Master of Time);
//   - one card that takes extra turns again and again (Sage of Hours, Time Sieve, buyback on Walk the Aeons);
//   - an extra-turn spell that goes to the graveyard plus a way to return or recast it (Time Warp + Archaeomancer,
//     Mystic Sanctuary, Snapcaster Mage);
//   - an extra-turn instant or sorcery plus a way to copy it (Narset's Reversal, Twinferno, Isochron Scepter);
//   - a combo that loops extra turns (Spellbook or curated "infinite turns" lines, any number of pieces).
// Final Fortune-style cards end their extra turn with "you lose the game", so they lead nowhere unless the deck can
// end the turn, counter that trigger or stop the loss (Sundial of the Infinite, Stifle, Platinum Angel). Extra
// turns given to an opponent (Eon Frolicker, Emrakul, the Promised End) are not the deck's own. This reading is the
// bracket's only: the calibrated scores still use PATTERNS.extraTurn.
import { REPEATABLE_EXTRA_TURN_SOURCES } from "../data/curated-cards.ts";
import type { DeckAnalysis } from "./analyze-tallies.ts";
import { normalizeText, stripReminderText } from "./classify.ts";
import type { DeckEntry } from "./types.ts";

/** The deck's extra-turn cards and the cards that decide whether they chain. Names, one entry per card name
 * except `cards` and `selfLoss`, which hold one entry per copy. */
export interface ExtraTurnChain {
  /** The deck's own extra-turn cards (one entry per copy). */
  cards: string[];
  /** Cards whose extra turn goes to an opponent or another player; not counted. */
  forOthers: string[];
  /** Own extra-turn cards whose extra turn ends in a loss (one entry per copy). */
  selfLoss: string[];
  /** Own extra-turn cards whose turn depends on a vote, a flip or an opponent (Plea for Power, Seedtime): they
   * count as extra-turn cards but are not worth recurring or copying, and a vote gives no sure second turn. */
  chance: string[];
  /** Own extra-turn cards that give more than one extra turn by themselves. */
  multi: string[];
  /** Cards that take extra turns again and again on their own. */
  repeatable: string[];
  /** Own extra-turn instants and sorceries that stay in the graveyard (not exiled or shuffled away). */
  recurrable: string[];
  /** Own extra-turn instants and sorceries, with their mana value (copy effects may cap it). */
  spells: { name: string; mv: number }[];
  /** Cards that end the turn, counter a triggered ability or stop the loss. */
  escapes: string[];
  /** Cards that return or recast an instant or sorcery from the graveyard. */
  recursion: string[];
  /** Cards that copy an instant or sorcery spell, with a mana-value cap when they have one (Isochron Scepter). */
  copies: { name: string; maxMv: number | null }[];
}

/** One sentence that gives a turn: "take an extra turn", "takes two extra turns", "an additional turn". */
const GIVES_TURN = /\btakes? (an|two|three) extra turns?\b|additional turn after this one/;
/** The extra turn goes to someone else: an opponent, "that player", a gift, the Hydra, a random player. */
const FOR_OTHERS =
  /(target opponent|that player|an opponent|the hydra|the player who|chosen (player|opponent))\b[^.]*extra turn|gift an extra turn/;
const MULTI =
  /\b(two|three) extra turns\b|extra turn after this one for each|for each [^.]*take an extra turn/;
const SELF_LOSS = /you lose the game/;
const CHANCE = /\bvotes?\b|win the flip|if an opponent/;
/** A cleave card's bracketed words disappear when cleaved (Alchemist's Gambit then takes a plain extra turn). */
const CLEAVE_TEXT = /\[[^\]]*\]/g;
const BUYBACK = /\bbuyback\b/;

const ESCAPE =
  /\bend the turn\b|counter target [^.]{0,50}triggered ability|\b(you|players) can't lose the game|if you would lose the game/;
const RECURSION =
  /return (up to (one|two) )?(another )?target (instant or sorcery |instant |sorcery |instant and\/or sorcery )?cards? from your graveyard to your hand|(instant and sorcery|instant or sorcery) cards in your graveyard have flashback|instant[^.]{0,40}in your graveyard gains flashback|cast (target )?(instant or sorcery|instant and sorcery) (spells?|cards?) from your graveyard|put (up to one )?target instant or sorcery card from your graveyard on top of your library/;
const COPY =
  /copy target (instant or sorcery |instant |sorcery )?spell|copy (that|the) spell|copy the exiled card|copy (a|each) card exiled with/;
/** "Copy that spell" only when the trigger is not limited to spells that target something (Bill Potts). */
const copiesSpells = (text: string) =>
  sentences(text).some(
    (s) => COPY.test(s) && !(/copy (that|the) spell/.test(s) && /\btargets?\b/.test(s)),
  );
const COPY_MV_CAP = /mana value (\d+) or less/;

const sentences = (text: string) => text.split(/[.\n]/);

function exilesOrShufflesItself(text: string, name: string): boolean {
  const own = name.split(" // ")[0]!.toLowerCase();
  return (
    text.includes(`exile ${own}`) ||
    text.includes("exile this spell") ||
    text.includes(`shuffle ${own} into`) ||
    /shuffle (it|this card) into its owner's library/.test(text)
  );
}

/** Reads the deck's extra-turn chain inputs; undefined when no card in the deck gives an extra turn. */
export function readExtraTurnChain(entries: readonly DeckEntry[]): ExtraTurnChain | undefined {
  const chain: ExtraTurnChain = {
    cards: [],
    forOthers: [],
    selfLoss: [],
    chance: [],
    multi: [],
    repeatable: [],
    recurrable: [],
    spells: [],
    escapes: [],
    recursion: [],
    copies: [],
  };
  for (const { qty, card } of entries) {
    const text = stripReminderText(normalizeText(card.o));
    const turnSentences = sentences(text).filter(
      (s) => GIVES_TURN.test(s) || /gift an extra turn/.test(s),
    );
    if (turnSentences.length) {
      const own = turnSentences.some((s) => !FOR_OTHERS.test(s) && GIVES_TURN.test(s));
      if (!own) chain.forOthers.push(card.n);
      else {
        for (let i = 0; i < qty; i++) chain.cards.push(card.n);
        if (SELF_LOSS.test(text.replace(CLEAVE_TEXT, "")))
          for (let i = 0; i < qty; i++) chain.selfLoss.push(card.n);
        const chance = turnSentences.some((s) => CHANCE.test(s));
        if (chance) chain.chance.push(card.n);
        if (MULTI.test(text) && !/\bvote/.test(text)) chain.multi.push(card.n);
        if (REPEATABLE_EXTRA_TURN_SOURCES.has(card.n) || BUYBACK.test(text))
          chain.repeatable.push(card.n);
        if (/\b(instant|sorcery)\b/i.test(card.t || "")) {
          chain.spells.push({ name: card.n, mv: card.m || 0 });
          if (!exilesOrShufflesItself(text, card.n)) chain.recurrable.push(card.n);
        }
      }
    }
    if (ESCAPE.test(text)) chain.escapes.push(card.n);
    if (RECURSION.test(text)) chain.recursion.push(card.n);
    if (copiesSpells(text) && /instant|sorcery|card exiled with|exiled card/.test(text)) {
      const cap = COPY_MV_CAP.exec(text);
      chain.copies.push({ name: card.n, maxMv: cap ? Number(cap[1]) : null });
    }
  }
  return chain.cards.length || chain.forOthers.length ? chain : undefined;
}

/** What the deck's extra turns mean for the bracket: over the Bracket 3 limit or not, and the reasoning lines. */
export interface ExtraTurnVerdict {
  overLimit: boolean;
  lines: string[];
}

const list = (names: readonly string[]) => [...new Set(names)].join(", ");
const one = (n: number, singular: string, plural: string) => (n === 1 ? singular : plural);

export function readExtraTurnVerdict(agg: DeckAnalysis, maxBelowB4: number): ExtraTurnVerdict {
  const chain = agg.extraTurnChain;
  const loops = (agg.detectedComboDetails || [])
    .map((c, i) =>
      /infinite turns/i.test(c.outcome || "") ? (agg.detectedCombos[i] as string) : null,
    )
    .filter((n): n is string => !!n);
  if (!chain && !loops.length) return { overLimit: false, lines: [] };

  const lines: string[] = [];
  const chains: string[] = [];
  const escapes = chain?.escapes || [];
  // A self-loss card leads nowhere without an escape: it is neither counted nor worth recurring or copying.
  const dead = new Set(escapes.length ? [] : chain?.selfLoss || []);
  // Recurring or copying a vote or a coin flip gives no sure extra turn.
  const unsure = new Set([...dead, ...(chain?.chance || [])]);
  const live = (chain?.cards || []).filter((n) => !dead.has(n));

  if (live.length > maxBelowB4)
    chains.push(`${live.length} extra-turn cards that can follow one another (${list(live)})`);
  const multi = (chain?.multi || []).filter((n) => !dead.has(n));
  if (multi.length)
    chains.push(`${list(multi)} ${one(multi.length, "gives", "give")} more than one extra turn`);
  const repeatable = chain?.repeatable || [];
  if (repeatable.length) chains.push(`${list(repeatable)} can take extra turns again and again`);
  const recurrable = (chain?.recurrable || []).filter((n) => !unsure.has(n));
  if (recurrable.length && chain?.recursion.length)
    chains.push(`${list(chain.recursion)} can return or recast ${list(recurrable)}`);
  const copies = (chain?.copies || []).filter((c) =>
    (chain?.spells || []).some((s) => !unsure.has(s.name) && (c.maxMv === null || s.mv <= c.maxMv)),
  );
  if (copies.length) {
    const copied = (chain?.spells || [])
      .filter((s) => !unsure.has(s.name) && copies.some((c) => c.maxMv === null || s.mv <= c.maxMv))
      .map((s) => s.name);
    chains.push(`${list(copies.map((c) => c.name))} can copy ${list(copied)}`);
  }
  if (loops.length) chains.push(`a combo loops extra turns (${loops.join("; ")})`);

  if (chains.length)
    lines.push(
      `Can chain extra turns: ${chains.join("; ")}. Brackets 1–3 allow no more than one extra turn.`,
    );
  const selfLoss = chain?.selfLoss || [];
  if (selfLoss.length && escapes.length)
    lines.push(
      `${list(selfLoss)} would make you lose at the end of the extra turn, but ${list(escapes)} can stop that.`,
    );
  if (dead.size)
    lines.push(
      `${list([...dead])}: you lose the game at the end of that extra turn, so it cannot lead into another one and is not counted (no card here ends the turn or stops the loss, as Sundial of the Infinite or Platinum Angel would).`,
    );
  if (chain?.forOthers.length)
    lines.push(
      `${list(chain.forOthers)} ${one(chain.forOthers.length, "gives", "give")} the extra turn to another player, so ${one(chain.forOthers.length, "it is", "they are")} not counted.`,
    );
  if (!chains.length && live.length === 1)
    lines.push(
      `Contains one extra-turn card (${live[0]}) and no way to recur, copy or loop it: fine in any bracket.`,
    );
  return { overLimit: chains.length > 0, lines };
}
