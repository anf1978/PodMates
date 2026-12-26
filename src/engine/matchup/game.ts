// Matchup simulator: one heads-up game of two decks, 40 life each, up to ROUNDS rounds. Each turn:
// untap, permanents do what they do every turn, draw (the starting player skips their first draw), play a
// land (a missing colour first), cast a tutor for a land if there is none and fewer than four in play, try to
// assemble a winning combo, cast mana pieces, tutor for a missing piece of the nearest combo (it arrives in
// hand), recast the commander (+2 mana each time it has died), cast other spells dearest first (a combo deck
// holds its tutors and instant or sorcery pieces; removal on the biggest enemy creature it can target, a wipe
// only when behind on board; Auras go on the best creature; team pumps wait until they win; counterspells are
// held), pay equip costs, then attack. Mana left unspent stays open for counterspells on the opponent's turn.
// One-shot mana (rituals, Lotus Petal, Spirit Guides) is spent only on a combo turn, the commander and mana
// pieces. See cards.ts and powers.ts for what cards do and combat.ts for attacking and blocking.
import { pay, unitsOf } from "../opening-hand/game.ts";
import type { SimCard } from "../opening-hand/cards.ts";
import type { MatchCard, MatchDeck } from "./cards.ts";
import { chooseAttackers, resolveCombat } from "./combat.ts";
import type { Creature } from "./combat.ts";
import {
  addInPlay,
  applyEffects,
  arrive,
  connect,
  cost,
  draw,
  kill,
  newPlayer,
  payWithOneShots,
  power,
  rememberTax,
  ROUNDS,
} from "./player.ts";
import type { Player, PlayerStats, WinMethod } from "./player.ts";

export { ROUNDS, STARTING_LIFE } from "./player.ts";
export type { PlayerStats, WinMethod } from "./player.ts";

export interface MatchGame {
  /** 0 or 1 (the deck's index), or -1 when nobody won within ROUNDS. */
  winner: number;
  round: number;
  method: WinMethod | null;
  first: number;
  players: [PlayerStats, PlayerStats];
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

/** The creature that carries Auras and Equipment: the commander first, then an evasive one, then the biggest. */
function bestCarrier(p: Player): Creature | null {
  const score = (c: Creature) =>
    (c.isCommander ? 100 : 0) + (c.evasive ? 10 : 0) + c.power + c.card.powers.perAttachment * 20;
  return p.board.reduce<Creature | null>((b, c) => (!b || score(c) > score(b) ? c : b), null);
}

function attachTo(c: Creature, card: MatchCard): void {
  const { attach } = card.powers;
  if (!attach) return;
  c.attached++;
  c.power += attach.power + c.card.powers.perAttachment;
  c.toughness += attach.power + c.card.powers.perAttachment;
  c.evasive ||= attach.evasive;
  c.doubleStrike ||= attach.doubles;
}

/** Everything in play that acts every turn. */
function upkeep(p: Player, o: Player): WinMethod | null {
  for (const card of p.ongoing.slice()) {
    const { eachTurn, grow, teamGrow } = card.powers;
    const won = applyEffects(p, o, eachTurn);
    if (won) return won;
    // Counters go on the card itself, or on the best creature when it isn't one.
    const target = grow ? p.board.find((c) => c.card === card) || bestCarrier(p) : null;
    if (target) {
      target.power += grow;
      target.toughness += grow;
    }
    if (teamGrow)
      for (const c of p.board) {
        c.power += teamGrow;
        c.toughness += teamGrow;
      }
  }
  return null;
}

/** A one-turn team pump, for as long as `during` runs. */
function pumped<T>(p: Player, card: MatchCard, during: () => T): T {
  const { surge, surgeEvasive } = card.powers;
  const n = surge === "count" ? p.board.length : surge;
  const before = p.board.map((c) => [c, c.evasive] as const);
  for (const [c] of before) {
    c.power += n;
    c.toughness += n;
    c.evasive ||= surgeEvasive;
  }
  const result = during();
  for (const [c, evasive] of before) {
    c.power -= n;
    c.toughness -= n;
    c.evasive = evasive;
  }
  return result;
}

const wouldKill = (p: Player, o: Player) =>
  resolveCombat(chooseAttackers(p.board, o.board), o.board, o.life).damage >= o.life;

function attack(p: Player, o: Player): boolean {
  const attackers = chooseAttackers(p.board, o.board);
  if (!attackers.length) return false;
  const result = resolveCombat(attackers, o.board, o.life);
  for (const a of attackers) a.tapped = true;
  for (const c of result.attackerLosses) kill(p, c);
  for (const c of result.defenderLosses) kill(o, c);
  return connect(o, result.unblocked);
}

/** Puts the biggest creature from the hand or graveyard into play, if it beats casting the spell for tempo. */
function reanimationTarget(p: Player, spell: MatchCard): MatchCard | null {
  return [...p.hand, ...p.grave]
    .filter((c) => c.isCreature && c !== spell && cost(c) >= Math.max(5, cost(spell) + 1))
    .reduce<MatchCard | null>((b, c) => (!b || c.power > b.power ? c : b), null);
}

/** Whether there is any point in casting it now. */
function worthCasting(p: Player, o: Player, card: MatchCard): boolean {
  const { powers } = card;
  if (card.role === "removal")
    return o.board.some((c) => !c.card.powers.shielded) || powers.arrive.damage >= o.life;
  if (card.role === "wipe") return power(o.board) >= power(p.board) + 3;
  if (powers.attach?.aura) return p.board.length > 0;
  if (powers.reanimates && !card.permanent) return !!reanimationTarget(p, card);
  if (powers.extraCombat && !card.permanent) return p.board.some((c) => !c.sick);
  if (powers.surge && !card.permanent) return false; // finish() casts these.
  return true;
}

/** One player's turn. Returns how the game was won this turn, or null. */
function takeTurn(p: Player, o: Player, turn: number, skipDraw: boolean): WinMethod | null {
  const entered = new Set<SimCard>();
  p.extraCombat = false;
  p.surging = null;
  for (const c of p.board) {
    c.sick = false;
    c.tapped = false;
  }
  const early = upkeep(p, o);
  if (early) return early;
  draw(p, skipDraw ? 0 : 1);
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

  const resolve = (card: MatchCard, isCommander = false) => {
    let extra = 0;
    if (card.hasX && (card.powers.counters === "x" || card.powers.arrive.damage)) {
      extra = pool.length;
      pool.length = 0;
    }
    return arrive(p, o, card, isCommander, turn, extra);
  };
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
      const won = resolve(ramp);
      if (won) return won;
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
    const won = resolve(zone.card, true);
    rememberTax(
      p.board.find((c) => c.card === zone.card),
      zone.tax,
    );
    if (won) return won;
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
    if (!p.hand.includes(card) || !worthCasting(p, o, card) || !pay(pool, card)) continue;
    p.hand.splice(p.hand.indexOf(card), 1);
    if (isThreat(card, false) && tryCounter(o)) continue;
    let resolving = card;
    if (card.role === "removal") {
      const target = o.board
        .filter((c) => !c.card.powers.shielded)
        .sort((a, b) => b.power - a.power)[0];
      if (target) {
        kill(o, target);
        // Its damage went to the creature, not the player.
        const { powers } = card;
        resolving = { ...card, powers: { ...powers, arrive: { ...powers.arrive, damage: 0 } } };
      }
      p.stats.removal++;
    } else if (card.role === "wipe") {
      for (const c of o.board.slice()) if (!c.card.powers.indestructible) kill(o, c);
      for (const c of p.board.slice()) if (!c.card.powers.indestructible) kill(p, c);
      p.stats.wipes++;
    }
    const target = card.powers.reanimates ? reanimationTarget(p, card) : null;
    if (target) {
      const from = p.hand.includes(target) ? p.hand : p.grave;
      from.splice(from.indexOf(target), 1);
      const won = arrive(p, o, target, false, turn);
      if (won) return won;
    }
    const carrier = card.powers.attach?.aura ? bestCarrier(p) : null;
    if (carrier) {
      attachTo(carrier, card);
      const more = p.ongoing.some((c) => c.powers.fetchesAura)
        ? p.lib.findIndex((c) => c.powers.attach?.aura && cost(c) <= cost(card))
        : -1;
      if (more >= 0) attachTo(carrier, p.lib.splice(more, 1)[0] as MatchCard);
    }
    const won = resolve(resolving);
    if (won) return won;
  }
  // Equipment: it stays with its carrier until that creature leaves.
  if (p.gear.length) {
    p.carrier ||= bestCarrier(p);
    for (const g of p.gear) {
      const equip = { generic: g.card.powers.attach?.equip ?? 0, pipMasks: [] };
      if (!p.carrier || g.on || !pay(pool, equip)) continue;
      g.on = true;
      attachTo(p.carrier, g.card);
    }
  }
  // Combat, with a held team pump when that wins on the spot.
  const finisher = p.hand.find(
    (c) =>
      c.powers.surge && !c.permanent && pay(pool.slice(), c) && pumped(p, c, () => wouldKill(p, o)),
  );
  if (finisher && !wouldKill(p, o)) {
    pay(pool, finisher);
    p.hand.splice(p.hand.indexOf(finisher), 1);
    if (!tryCounter(o) && pumped(p, finisher, () => attack(p, o))) return "combat";
  } else {
    const swing = () => attack(p, o);
    if (p.surging ? pumped(p, p.surging, swing) : swing()) return "combat";
    if (p.extraCombat || p.ongoing.some((c) => c.powers.extraCombat)) {
      for (const c of p.board) c.tapped = false;
      if (attack(p, o)) return "combat";
    }
  }
  p.openMana = pool.length;
  // Down to seven cards: the creatures go where reanimation can reach them, dearest first.
  if (p.hand.length > 7) {
    const extra = p.hand
      .slice()
      .sort((a, b) => cost(b) - cost(a))
      .slice(0, p.hand.length - 7);
    for (const c of extra) {
      p.hand.splice(p.hand.indexOf(c), 1);
      if (c.isCreature) p.grave.push(c);
    }
  }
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
      let method = takeTurn(p, o, round, round === 1 && i === first);
      // Extra turns, at most two in a row.
      for (let n = 0; !method && p.extraTurns > 0 && n < 2; n++) {
        p.extraTurns--;
        method = takeTurn(p, o, round, false);
      }
      p.extraTurns = 0;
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
