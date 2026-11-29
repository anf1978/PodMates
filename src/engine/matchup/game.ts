// Matchup simulator: one heads-up game of two decks, 40 life each, up to ROUNDS rounds. Each turn:
// untap, draw (the starting player skips their first draw), play a land (a missing colour first), cast a
// tutor for a land if there is none and fewer than four in play, try to assemble a winning combo, cast
// mana pieces, tutor for a missing piece of the nearest combo (it arrives in hand), recast the commander (+2 mana each time it has died), cast other spells dearest first
// (a combo deck holds its tutors and instant or sorcery pieces; removal on the biggest enemy creature, a wipe only when behind on board, burn, token makers,
// creatures; counterspells are held), then attack. Mana left unspent stays open for counterspells on the
// opponent's turn. One-shot mana (rituals, Lotus Petal, Spirit Guides) is spent only on a combo turn,
// the commander and mana pieces. See cards.ts for card roles and combat.ts for attacking and blocking.
import { pay, unitsOf, drawOpeningHand } from "../opening-hand/game.ts";
import type { SimCard } from "../opening-hand/cards.ts";
import type { MatchCard, MatchDeck } from "./cards.ts";
import { chooseAttackers, resolveCombat } from "./combat.ts";
import type { Creature } from "./combat.ts";

export const ROUNDS = 15;
export const STARTING_LIFE = 40;
const BURN_DAMAGE = 3;

/** "points": nobody won within ROUNDS; the side clearly ahead (life + 3 x board power, by more than
 * 10%) is credited, and the summary keeps these apart from outright wins. */
export type WinMethod = "combat" | "combo" | "burn" | "points";

export interface PlayerStats {
  removal: number;
  wipes: number;
  counters: number;
  comboAttempts: number;
  /** Total power on the battlefield at the end of the player's round-6 turn. */
  boardRound6: number;
  /** Turn the commander was first cast (0 = never). */
  commanderTurn: number;
  mulligans: number;
}

export interface MatchGame {
  /** 0 or 1 (the deck's index), or -1 when nobody won within ROUNDS. */
  winner: number;
  round: number;
  method: WinMethod | null;
  first: number;
  players: [PlayerStats, PlayerStats];
}

interface Player {
  deck: MatchDeck;
  life: number;
  hand: MatchCard[];
  lib: MatchCard[];
  lands: SimCard[];
  sources: { card: SimCard; since: number }[];
  board: Creature[];
  /** Names of permanents in play, for combo pieces. */
  inPlay: Map<string, number>;
  cmdZone: { card: MatchCard; tax: number }[];
  /** Token-making permanents in play: each makes a 1/1 at the start of the turn. */
  tokenMakers: number;
  /** Draw permanents in play: each draws one more card at the start of the turn. */
  drawEngines: number;
  openMana: number;
  stats: PlayerStats;
}

const cost = (c: SimCard) => c.cost;
const power = (list: readonly Creature[]) => list.reduce((s, c) => s + c.power, 0);

function newPlayer(deck: MatchDeck, rng: () => number): Player {
  const opening = drawOpeningHand(deck.library, rng, 7 + ROUNDS + 10);
  return {
    deck,
    life: STARTING_LIFE,
    hand: opening.hand,
    lib: opening.library,
    lands: [],
    sources: [],
    board: [],
    inPlay: new Map(),
    cmdZone: deck.commanders.map((card) => ({ card, tax: 0 })),
    tokenMakers: 0,
    drawEngines: 0,
    openMana: 0,
    stats: {
      removal: 0,
      wipes: 0,
      counters: 0,
      comboAttempts: 0,
      boardRound6: 0,
      commanderTurn: 0,
      mulligans: opening.mulligans,
    },
  };
}

const TOKEN: MatchCard = {
  name: "Token",
  kind: "spell",
  generic: 0,
  pips: [],
  produces: "",
  output: 0,
  tapped: false,
  creature: true,
  tutor: false,
  isCommander: false,
  cost: 0,
  prodMask: 0,
  pipMasks: [],
  power: 1,
  toughness: 1,
  isCreature: true,
  permanent: true,
  evasive: false,
  haste: false,
  role: "none",
  free: false,
};
const token = (size: number, sick: boolean): Creature => ({
  card: TOKEN,
  power: size,
  toughness: size,
  evasive: false,
  sick,
  tapped: false,
  isCommander: false,
});

function draw(p: Player, n: number): void {
  for (let i = 0; i < n; i++) {
    const card = p.lib.shift();
    if (card) p.hand.push(card);
  }
}

const addInPlay = (p: Player, name: string) => p.inPlay.set(name, (p.inPlay.get(name) || 0) + 1);
function removeInPlay(p: Player, name: string): void {
  const n = (p.inPlay.get(name) || 0) - 1;
  if (n > 0) p.inPlay.set(name, n);
  else p.inPlay.delete(name);
}

/** A creature leaves play: commanders go back to the command zone with 2 more tax. */
function kill(p: Player, c: Creature): void {
  p.board.splice(p.board.indexOf(c), 1);
  removeInPlay(p, c.card.name);
  if (c.isCommander) {
    const zone = p.cmdZone.find((z) => z.card === c.card);
    if (zone) zone.tax += 2;
    else p.cmdZone.push({ card: c.card, tax: 2 });
  }
}

/** The opponent counters `target` if it holds a counterspell it can pay for with its open mana. */
function tryCounter(o: Player): boolean {
  const counter = o.hand
    .filter((c) => c.role === "counter" && (c.free || cost(c) <= o.openMana))
    .sort((a, b) => Number(b.free) - Number(a.free) || cost(a) - cost(b))[0];
  if (!counter) return false;
  o.hand.splice(o.hand.indexOf(counter), 1);
  if (!counter.free) o.openMana -= cost(counter);
  o.stats.counters++;
  return true;
}

const isThreat = (c: MatchCard, isCommander: boolean) =>
  isCommander || c.role === "wipe" || (c.isCreature && c.power >= 4);

function enter(p: Player, card: MatchCard, isCommander: boolean, turn: number): void {
  if (card.permanent) addInPlay(p, card.name);
  if (card.kind === "source") p.sources.push({ card, since: turn });
  if (card.isCreature) {
    p.board.push({
      card,
      power: card.power,
      toughness: card.toughness,
      evasive: card.evasive,
      sick: !card.haste,
      tapped: false,
      isCommander,
    });
  }
}

/** Pays `card` (or `amount` generic) from the pool, adding one-shot mana from the hand only when the
 * pool alone is short; the one-shot cards used are spent. Never uses `keep` (combo pieces). */
function payWithOneShots(
  p: Player,
  pool: number[],
  card: Pick<SimCard, "generic" | "pipMasks">,
  keep: ReadonlySet<MatchCard> = new Set(),
): boolean {
  if (pay(pool, card)) return true;
  const extra = p.hand.filter((c) => c.kind === "oneShot" && !keep.has(c));
  for (let n = 1; n <= extra.length; n++) {
    const trial = pool.concat(extra.slice(0, n).flatMap(unitsOf));
    if (pay(trial, card)) {
      for (const c of extra.slice(0, n)) p.hand.splice(p.hand.indexOf(c), 1);
      pool.length = 0;
      pool.push(...trial);
      return true;
    }
  }
  return false;
}

/** Tries each win combo: every piece in play, in hand or in the command zone (tutors fetch missing
 * pieces), cast together this turn. Returns true when it resolves. */
function tryCombo(p: Player, o: Player, pool: number[]): boolean {
  for (const pieces of p.deck.combos) {
    const needed = pieces.filter((n) => !p.inPlay.has(n));
    const fromHand = needed.map((n) => p.hand.find((c) => c.name === n) || null);
    const fromZone = needed.map((n, i) =>
      fromHand[i] ? null : p.cmdZone.find((z) => z.card.name === n) || null,
    );
    const missing = needed.filter((_, i) => !fromHand[i] && !fromZone[i]).length;
    const tutors = p.hand.filter((c) => c.tutor).sort((a, b) => cost(a) - cost(b));
    if (missing > tutors.length) continue;
    const used = tutors.slice(0, missing);
    const total =
      used.reduce((s, c) => s + cost(c), 0) +
      fromHand.reduce((s, c) => s + (c ? cost(c) : 0), 0) +
      fromZone.reduce((s, z) => s + (z ? cost(z.card) + z.tax : 0), 0) +
      // A tutored piece still has to be cast: count it at 2.
      missing * 2;
    const pieceCards = new Set(fromHand.filter((c): c is MatchCard => !!c));
    for (const t of used) pieceCards.add(t);
    const spare = p.hand.filter((c) => c.kind === "oneShot" && !pieceCards.has(c)).length;
    if (total > pool.length + spare) continue;
    p.stats.comboAttempts++;
    if (!payWithOneShots(p, pool, { generic: total, pipMasks: [] }, pieceCards)) continue;
    for (const t of used) p.hand.splice(p.hand.indexOf(t), 1);
    if (needed.length && tryCounter(o)) {
      // The last piece is countered and lost.
      const lost = fromHand.filter(Boolean).pop();
      if (lost) p.hand.splice(p.hand.indexOf(lost), 1);
      return false;
    }
    return true;
  }
  return false;
}

/** Casts a tutor for a missing piece of the combo with the fewest missing pieces. */
function tutorTowardCombo(p: Player, pool: number[]): void {
  let best: string[] | null = null;
  for (const pieces of p.deck.combos) {
    const missing = pieces.filter(
      (n) =>
        !p.inPlay.has(n) &&
        !p.hand.some((c) => c.name === n) &&
        !p.cmdZone.some((z) => z.card.name === n),
    );
    if (missing.length && (!best || missing.length < best.length)) best = missing;
  }
  if (!best) return;
  const wanted = best;
  const idx = p.lib.findIndex((c) => wanted.includes(c.name));
  if (idx < 0) return;
  const tutor = p.hand
    .filter((c) => c.tutor)
    .sort((a, b) => cost(a) - cost(b))
    .find((c) => payWithOneShots({ ...p, hand: p.hand.slice() }, pool.slice(), c));
  if (!tutor || !payWithOneShots(p, pool, tutor)) return;
  p.hand.splice(p.hand.indexOf(tutor), 1);
  const [piece] = p.lib.splice(idx, 1);
  p.hand.push(piece as MatchCard);
}

/** One player's turn. Returns how the game was won this turn, or null. */
function takeTurn(p: Player, o: Player, turn: number, skipDraw: boolean): WinMethod | null {
  const entered = new Set<SimCard>();
  for (const c of p.board) {
    c.sick = false;
    c.tapped = false;
  }
  for (let t = 0; t < p.tokenMakers; t++) p.board.push(token(1, true));
  draw(p, (skipDraw ? 0 : 1) + p.drawEngines);
  const playLand = (land: SimCard) => {
    p.lands.push(land);
    addInPlay(p, land.name); // lands can be combo pieces (Gaea's Cradle)
    if (land.tapped) entered.add(land);
  };
  // Land drop.
  let have = 0;
  for (const l of p.lands) have |= l.prodMask;
  const handLands = p.hand.filter((c) => c.kind === "land");
  if (handLands.length) {
    const need = (l: SimCard) => (l.prodMask & ~have ? 2 : 0) + (l.tapped ? 0 : 1);
    const best = handLands.sort((a, b) => need(b) - need(a))[0] as MatchCard;
    p.hand.splice(p.hand.indexOf(best), 1);
    playLand(best);
  }
  const pool: number[] = [];
  for (const l of p.lands) if (!entered.has(l)) pool.push(...unitsOf(l));
  for (const s of p.sources)
    if (!(s.card.creature && s.since === turn)) pool.push(...unitsOf(s.card));
  // Desperate tutor for a land.
  if (!handLands.length && p.lands.length < 4) {
    const tutor = p.hand.find((c) => c.tutor && pay(pool.slice(), c));
    const idx = p.lib.findIndex((c) => c.kind === "land");
    if (tutor && idx >= 0) {
      pay(pool, tutor);
      p.hand.splice(p.hand.indexOf(tutor), 1);
      const [land] = p.lib.splice(idx, 1);
      playLand(land as MatchCard);
      if (!(land as MatchCard).tapped) pool.push(...unitsOf(land as MatchCard));
    }
  }
  if (p.deck.combos.length && tryCombo(p, o, pool)) return "combo";

  // Mana pieces, cheapest first.
  for (;;) {
    const ramp = p.hand
      .filter((c) => c.kind === "source" || c.kind === "landRamp")
      .sort((a, b) => cost(a) - cost(b))
      .find((c) => payWithOneShots({ ...p, hand: p.hand.slice() }, pool.slice(), c));
    if (!ramp || !payWithOneShots(p, pool, ramp)) break;
    p.hand.splice(p.hand.indexOf(ramp), 1);
    if (ramp.kind === "landRamp") playLand({ ...ramp, kind: "land", tapped: true });
    else {
      enter(p, ramp, false, turn);
      if (!ramp.creature) pool.push(...unitsOf(ramp));
    }
  }
  if (p.deck.combos.length) tutorTowardCombo(p, pool);
  // The commander (with tax).
  for (const zone of p.cmdZone.slice()) {
    const taxed = { generic: zone.card.generic + zone.tax, pipMasks: zone.card.pipMasks };
    if (!payWithOneShots(p, pool, taxed)) continue;
    p.cmdZone.splice(p.cmdZone.indexOf(zone), 1);
    if (!p.stats.commanderTurn) p.stats.commanderTurn = turn;
    if (tryCounter(o)) {
      p.cmdZone.push({ card: zone.card, tax: zone.tax + 2 });
      continue;
    }
    enter(p, zone.card, true, turn);
  }
  // Everything else, dearest first. A combo deck holds its tutors and its instant and sorcery combo
  // pieces for the combo turn.
  const pieces = new Set(p.deck.combos.flat());
  const hold = (c: MatchCard) =>
    p.deck.combos.length > 0 && (c.tutor || (!c.permanent && pieces.has(c.name)));
  const spells = p.hand
    .filter((c) => c.kind === "spell" && c.role !== "counter" && !hold(c))
    .sort((a, b) => cost(b) - cost(a));
  for (const card of spells) {
    if (card.role === "removal" && !o.board.length) continue;
    if (card.role === "wipe" && power(o.board) < power(p.board) + 3) continue;
    if (!pay(pool, card)) continue;
    p.hand.splice(p.hand.indexOf(card), 1);
    if (isThreat(card, false) && tryCounter(o)) continue;
    if (card.role === "removal") {
      const target = o.board.slice().sort((a, b) => b.power - a.power)[0];
      if (target) kill(o, target);
      p.stats.removal++;
    } else if (card.role === "wipe") {
      for (const c of o.board.slice()) kill(o, c);
      for (const c of p.board.slice()) kill(p, c);
      p.stats.wipes++;
    } else if (card.role === "burn") {
      o.life -= BURN_DAMAGE;
      if (o.life <= 0) return "burn";
    } else if (card.role === "draw") {
      if (card.permanent) p.drawEngines++;
      else draw(p, 2);
    } else if (card.role === "tokens") {
      if (card.permanent) p.tokenMakers++;
      else p.board.push(token(2, true));
    }
    enter(p, card, false, turn);
  }
  // Combat.
  const attackers = chooseAttackers(p.board, o.board);
  if (attackers.length) {
    const result = resolveCombat(attackers, o.board, o.life);
    for (const a of attackers) a.tapped = true;
    for (const c of result.attackerLosses) kill(p, c);
    for (const c of result.defenderLosses) kill(o, c);
    o.life -= result.damage;
    if (o.life <= 0) return "combat";
  }
  p.openMana = pool.length;
  return null;
}

/** Plays one game; `first` (0 or 1) takes the first turn. */
export function playMatch(
  decks: readonly [MatchDeck, MatchDeck],
  first: number,
  rng: () => number,
): MatchGame {
  const players: [Player, Player] = [newPlayer(decks[0], rng), newPlayer(decks[1], rng)];
  const order = first === 0 ? [0, 1] : [1, 0];
  for (let round = 1; round <= ROUNDS; round++) {
    for (const i of order) {
      const p = players[i] as Player;
      const o = players[1 - i] as Player;
      const method = takeTurn(p, o, round, round === 1 && i === first);
      if (round === 6) p.stats.boardRound6 = power(p.board);
      if (method) {
        return { winner: i, round, method, first, players: [players[0].stats, players[1].stats] };
      }
    }
  }
  const score = (p: Player) => Math.max(p.life, 0) + 3 * power(p.board);
  const [s0, s1] = [score(players[0]), score(players[1])];
  const winner = s0 > s1 * 1.1 ? 0 : s1 > s0 * 1.1 ? 1 : -1;
  return {
    winner,
    round: ROUNDS,
    method: winner < 0 ? null : "points",
    first,
    players: [players[0].stats, players[1].stats],
  };
}
