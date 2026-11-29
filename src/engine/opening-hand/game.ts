// One goldfished game: shuffle, mulligan, then turns 1-TURNS with a sensible, fixed play pattern.
// Each turn: draw (multiplayer: the first player draws too), play a land (one that adds a colour the hand
// needs first, untapped before tapped), and if there is no land to play and fewer than four in play, cast a
// tutor for a land. Then cast mana (sources, land ramp) cheapest first, then the commander, then other
// spells, dearest first, with what is left. One-shot mana is spent only on mana pieces or the commander.
import { bitCount, colorMask } from "./cards.ts";
import type { SimCard } from "./cards.ts";
import { chooseBottom, isKeepable } from "./mulligan.ts";
import { shuffled } from "./rng.ts";

export const TURNS = 6;

export interface GameResult {
  /** 0 = kept the first 7; 1 = kept after the free mulligan; 2 = kept 6; 3 = 5; 4 = 4. */
  mulligans: number;
  /** Per turn 1..TURNS (index 0 unused): lands in play at the end of the turn. */
  lands: number[];
  /** Mana the deck could make that turn (after its land drop, plus rocks cast that turn). */
  mana: number[];
  /** Mana actually spent on spells that turn. */
  spent: number[];
  /** First turn a commander was cast, or 0 if not by TURNS. */
  commanderTurn: number;
  /** Turn by which every colour of the deck could be made, or 0 if not by TURNS. */
  colorsTurn: number;
  /** Lands seen (hand, play and tutored) by the end of TURNS. */
  landsSeen: number;
  /** True when a tutor fetched a land. */
  tutoredLand: boolean;
}

/** A unit of mana: the colours it can be, as a colour mask (cards.ts colorMask). */
type Unit = number;

/** Colours per mask, for the six colour bits. */
const COUNT = Array.from({ length: 64 }, (_, m) => bitCount(m));
const width = (u: number) => COUNT[u] as number;

/** Pays `card` from `units` when possible, removing what it used. Pips with the fewest options go first
 * (`pipMasks` is sorted that way), each from the unit with the fewest colours that can pay it; generic
 * mana then comes from the least flexible units. */
export function pay(units: Unit[], card: Pick<SimCard, "generic" | "pipMasks">): boolean {
  if (units.length < card.generic + card.pipMasks.length) return false;
  const pool = units.slice();
  for (const pip of card.pipMasks) {
    let best = -1;
    for (let i = 0; i < pool.length; i++) {
      const u = pool[i] as number;
      if (u & pip && (best < 0 || width(u) < width(pool[best] as number))) best = i;
    }
    if (best < 0) return false;
    pool.splice(best, 1);
  }
  if (pool.length < card.generic) return false;
  pool.sort((a, b) => width(a) - width(b));
  pool.splice(0, card.generic);
  units.length = 0;
  units.push(...pool);
  return true;
}

export const unitsOf = (c: SimCard): Unit[] => Array<number>(c.output).fill(c.prodMask);

/** Shuffles, mulligans by the standard rule and returns the kept hand and the library (top first).
 * `depth` is how many cards from the top a game can draw (the rest keep an arbitrary order). */
export function drawOpeningHand<C extends SimCard>(
  library: readonly C[],
  rng: () => number,
  depth = 7 + TURNS,
) {
  let mulligans = 0;
  for (;;) {
    // Seven cards, then one draw a turn: only the top 7 + TURNS cards are ever drawn. A tutor's land
    // search reads the rest, in any order.
    const deck = shuffled(library, rng, depth);
    const seven = deck.slice(0, 7);
    const toBottom = Math.max(0, mulligans - 1);
    const keepSize = 7 - toBottom;
    if (isKeepable(seven, keepSize) || keepSize <= 4) {
      const bottom = chooseBottom(seven, toBottom);
      const hand = seven.filter((_, i) => !bottom.has(i));
      const rest = deck.slice(7).concat(seven.filter((_, i) => bottom.has(i)));
      return { hand, library: rest, mulligans };
    }
    mulligans++;
  }
}

export function playGame(
  library: readonly SimCard[],
  commanders: readonly SimCard[],
  deckColors: string,
  rng: () => number,
): GameResult {
  const opening = drawOpeningHand(library, rng);
  const hand = opening.hand;
  const lib = opening.library;
  const lands: SimCard[] = []; // lands and land-ramp lands in play
  const sources: { card: SimCard; sinceTurn: number }[] = [];
  const cmdLeft = commanders.slice();
  const out: GameResult = {
    mulligans: opening.mulligans,
    lands: [0],
    mana: [0],
    spent: [0],
    commanderTurn: 0,
    colorsTurn: 0,
    landsSeen: hand.filter((c) => c.kind === "land").length,
    tutoredLand: false,
  };
  const enteredTapped = new Set<SimCard>();
  const needMask = colorMask(deckColors.replace(/C/g, ""));

  for (let turn = 1; turn <= TURNS; turn++) {
    enteredTapped.clear();
    const drawn = lib.shift();
    if (drawn) {
      hand.push(drawn);
      if (drawn.kind === "land") out.landsSeen++;
    }
    const units = (): Unit[] => {
      const u: Unit[] = [];
      for (const land of lands) if (!enteredTapped.has(land)) u.push(...unitsOf(land));
      for (const s of sources)
        if (!(s.card.creature && s.sinceTurn === turn)) u.push(...unitsOf(s.card));
      return u;
    };
    const playLand = (land: SimCard) => {
      lands.push(land);
      if (land.tapped) enteredTapped.add(land);
    };

    // Land drop: a land adding a missing colour first, untapped before tapped.
    let have = 0;
    for (const l of lands) have |= l.prodMask;
    const handLands = hand.filter((c) => c.kind === "land");
    const score = (l: SimCard) => (l.prodMask & needMask & ~have ? 2 : 0) + (l.tapped ? 0 : 1);
    let landPlayed = false;
    if (handLands.length) {
      const best = handLands.sort((a, b) => score(b) - score(a))[0] as SimCard;
      hand.splice(hand.indexOf(best), 1);
      playLand(best);
      landPlayed = true;
    }
    let pool = units();
    let spent = 0;
    let made = pool.length;

    // Desperate tutor: no land to play and fewer than four in play.
    if (!landPlayed && lands.length < 4) {
      const tutor = hand.find((c) => c.tutor && pay(pool.slice(), c));
      const landIdx = lib.findIndex((c) => c.kind === "land" && !c.tapped);
      const anyLand = landIdx >= 0 ? landIdx : lib.findIndex((c) => c.kind === "land");
      if (tutor && anyLand >= 0) {
        pay(pool, tutor);
        spent += tutor.cost;
        hand.splice(hand.indexOf(tutor), 1);
        const [found] = lib.splice(anyLand, 1);
        playLand(found as SimCard);
        out.tutoredLand = true;
        out.landsSeen++;
        if (!(found as SimCard).tapped) {
          pool.push(...unitsOf(found as SimCard));
          made++;
        }
      }
    }

    const oneShots = () => hand.filter((c) => c.kind === "oneShot");
    const castWithOneShots = (card: SimCard): boolean => {
      if (pay(pool, card)) return true;
      const extra = oneShots();
      for (let n = 1; n <= extra.length; n++) {
        const trial = pool.concat(extra.slice(0, n).flatMap(unitsOf));
        if (pay(trial, card)) {
          for (const c of extra.slice(0, n)) hand.splice(hand.indexOf(c), 1);
          pool = trial;
          made += n;
          return true;
        }
      }
      return false;
    };

    // Mana pieces, cheapest first.
    for (;;) {
      const ramp = hand
        .filter((c) => c.kind === "source" || c.kind === "landRamp")
        .sort((a, b) => a.cost - b.cost)
        .find((c) => pay(pool.concat(oneShots().flatMap(unitsOf)), c));
      if (!ramp || !castWithOneShots(ramp)) break;
      hand.splice(hand.indexOf(ramp), 1);
      spent += ramp.cost;
      if (ramp.kind === "landRamp") {
        const fetched = { ...ramp, kind: "land" as const, tapped: true };
        playLand(fetched);
      } else {
        sources.push({ card: ramp, sinceTurn: turn });
        if (!ramp.creature) {
          pool.push(...unitsOf(ramp));
          made += ramp.output;
        }
      }
    }
    // The commander.
    for (const cmd of cmdLeft.slice()) {
      if (castWithOneShots(cmd)) {
        spent += cmd.cost;
        cmdLeft.splice(cmdLeft.indexOf(cmd), 1);
        if (!out.commanderTurn) out.commanderTurn = turn;
        if (cmd.kind === "source") sources.push({ card: cmd, sinceTurn: turn });
      }
    }
    // Everything else, dearest first.
    const spells = hand.filter((c) => c.kind === "spell").sort((a, b) => b.cost - a.cost);
    for (const spell of spells) {
      if (pay(pool, spell)) {
        spent += spell.cost;
        hand.splice(hand.indexOf(spell), 1);
      }
    }

    out.lands.push(lands.length);
    out.mana.push(made);
    out.spent.push(spent);
    if (!out.colorsTurn) {
      let can = 0;
      for (const l of lands) can |= l.prodMask;
      for (const src of sources) can |= src.card.prodMask;
      if ((can & needMask) === needMask) out.colorsTurn = turn;
    }
  }
  return out;
}
