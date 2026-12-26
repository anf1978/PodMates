// Matchup simulator: one player's state and the small steps a turn is made of (cards arriving, leaving and
// taking effect, paying with one-shot mana). game.ts plays the turns.
import { drawOpeningHand, pay, unitsOf } from "../opening-hand/game.ts";
import type { SimCard } from "../opening-hand/cards.ts";
import type { MatchCard, MatchDeck } from "./cards.ts";
import { hit } from "./combat.ts";
import type { Creature } from "./combat.ts";
import { NO_POWERS } from "./powers.ts";
import type { Effects } from "./powers.ts";

export const ROUNDS = 15;
export const STARTING_LIFE = 40;
export const LETHAL_POISON = 10;
export const LETHAL_COMMANDER_DAMAGE = 21;
/** Cards a Commander library holds after the opening hand. */
const LIBRARY_LEFT = 92;
/** A board this wide stops growing: it has won or been wiped long before. */
const MAX_BOARD = 40;

/** "points": nobody won within ROUNDS; the side clearly ahead (life + 3 x board power, by more than
 * 10%) is credited, and the summary keeps these apart from outright wins. */
export type WinMethod = "combat" | "combo" | "burn" | "mill" | "points";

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

export interface Player {
  deck: MatchDeck;
  life: number;
  poison: number;
  /** Cards milled from the library, and cards drawn. */
  milled: number;
  drawn: number;
  /** Combat damage taken from each opposing commander. */
  commanderDamage: Map<string, number>;
  hand: MatchCard[];
  lib: MatchCard[];
  /** Creatures that died or were discarded, for reanimation. */
  grave: MatchCard[];
  lands: SimCard[];
  sources: { card: SimCard; since: number }[];
  board: Creature[];
  /** Permanents in play with something to do every turn or for the team. */
  ongoing: MatchCard[];
  /** Equipment in play; `on` once its equip cost is paid for the current carrier. */
  gear: { card: MatchCard; on: boolean }[];
  carrier: Creature | null;
  /** Names of permanents in play, for combo pieces. */
  inPlay: Map<string, number>;
  cmdZone: { card: MatchCard; tax: number }[];
  extraTurns: number;
  extraCombat: boolean;
  /** A permanent that pumps the team the turn it arrives (Craterhoof Behemoth). */
  surging: MatchCard | null;
  openMana: number;
  stats: PlayerStats;
}

export const cost = (c: SimCard) => c.cost;
export const power = (list: readonly Creature[]) => list.reduce((s, c) => s + c.power, 0);

export function newPlayer(deck: MatchDeck, rng: () => number): Player {
  const opening = drawOpeningHand(deck.library, rng, 7 + ROUNDS * 3);
  return {
    deck,
    life: STARTING_LIFE,
    poison: 0,
    milled: 0,
    drawn: 0,
    commanderDamage: new Map(),
    hand: opening.hand,
    lib: opening.library,
    grave: [],
    lands: [],
    sources: [],
    board: [],
    ongoing: [],
    gear: [],
    carrier: null,
    inPlay: new Map(),
    cmdZone: deck.commanders.map((card) => ({ card, tax: 0 })),
    extraTurns: 0,
    extraCombat: false,
    surging: null,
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
  powers: NO_POWERS,
  hasX: false,
};

export function draw(p: Player, n: number): void {
  for (let i = 0; i < n; i++) {
    const card = p.lib.shift();
    if (!card) return;
    p.drawn++;
    p.hand.push(card);
  }
}

export const addInPlay = (p: Player, name: string) =>
  p.inPlay.set(name, (p.inPlay.get(name) || 0) + 1);
function removeInPlay(p: Player, name: string): void {
  const n = (p.inPlay.get(name) || 0) - 1;
  if (n > 0) p.inPlay.set(name, n);
  else p.inPlay.delete(name);
}

/** Standing bonus from everything in play. */
const teamBonus = (p: Player) => p.ongoing.reduce((s, c) => s + c.powers.team, 0);

function addCreature(p: Player, card: MatchCard, size: number, isCommander: boolean): void {
  if (p.board.length >= MAX_BOARD) return;
  const bonus = teamBonus(p);
  p.board.push({
    card,
    power: size + bonus,
    toughness: Math.max(1, card.toughness - card.power + size) + bonus,
    evasive: card.evasive,
    doubleStrike: card.powers.doubleStrike,
    sick: !card.haste,
    tapped: false,
    isCommander,
    attached: 0,
  });
}

/** Applies an arrival or a turn's worth of triggers. Returns how it won, if it did. */
export function applyEffects(p: Player, o: Player, e: Effects): WinMethod | null {
  const flying = e.tokenEvasive;
  for (let i = 0; i < e.tokens; i++)
    addCreature(p, flying ? { ...TOKEN, evasive: true } : TOKEN, e.tokenPower, false);
  if (e.draw) draw(p, e.draw);
  o.life -= e.damage;
  o.milled += e.mill;
  if (e.damage && o.life <= 0) return "burn";
  return e.mill && o.milled + o.drawn >= LIBRARY_LEFT ? "mill" : null;
}

/** A permanent enters (or an instant or sorcery resolves). `extra` is mana spent on {X}. */
export function arrive(
  p: Player,
  o: Player,
  card: MatchCard,
  isCommander: boolean,
  turn: number,
  extra = 0,
): WinMethod | null {
  const { powers } = card;
  if (card.permanent) addInPlay(p, card.name);
  if (card.kind === "source") p.sources.push({ card, since: turn });
  if (card.isCreature) {
    const counters = powers.counters === "x" ? extra : powers.counters;
    addCreature(p, card, card.power + counters, isCommander);
  }
  if (card.permanent) {
    const each = powers.eachTurn;
    if (powers.team)
      for (const c of p.board)
        if (c.card !== card) {
          c.power += powers.team;
          c.toughness += powers.team;
        }
    const active =
      each.damage || each.tokens || each.draw || each.mill || powers.grow || powers.teamGrow;
    if (active || powers.team || powers.extraCombat || powers.fetchesAura) p.ongoing.push(card);
    if (powers.attach && !powers.attach.aura) p.gear.push({ card, on: false });
    if (powers.surge) p.surging = card;
  } else {
    if (powers.extraTurn) p.extraTurns++;
    if (powers.extraCombat) p.extraCombat = true;
  }
  if (!card.permanent && card.hasX && powers.arrive.damage)
    return applyEffects(p, o, { ...powers.arrive, damage: extra });
  return applyEffects(p, o, powers.arrive);
}

/** A creature leaves play: commanders go back to the command zone with 2 more tax. */
export function kill(p: Player, c: Creature): void {
  p.board.splice(p.board.indexOf(c), 1);
  if (p.carrier === c) {
    p.carrier = null;
    for (const g of p.gear) g.on = false;
  }
  if (c.card.name === TOKEN.name) return;
  removeInPlay(p, c.card.name);
  const i = p.ongoing.indexOf(c.card);
  if (i >= 0) {
    p.ongoing.splice(i, 1);
    const { team } = c.card.powers;
    if (team)
      for (const other of p.board) {
        other.power -= team;
        other.toughness -= team;
      }
  }
  if (c.isCommander) p.cmdZone.push({ card: c.card, tax: 2 * ((taxes.get(c) ?? 0) + 1) });
  else p.grave.push(c.card);
}
/** Times each commander on the battlefield had already died. */
const taxes = new WeakMap<Creature, number>();
export function rememberTax(c: Creature | undefined, tax: number): void {
  if (c) taxes.set(c, tax / 2);
}

/** Unblocked combat damage to a player: life, poison and commander damage. Returns true when it kills. */
export function connect(o: Player, unblocked: readonly Creature[]): boolean {
  for (const c of unblocked) {
    const damage = hit(c);
    if (c.card.powers.infect) o.poison += damage;
    else o.life -= damage;
    o.poison += c.card.powers.toxic;
    if (c.isCommander)
      o.commanderDamage.set(c.card.name, (o.commanderDamage.get(c.card.name) || 0) + damage);
  }
  return (
    o.life <= 0 ||
    o.poison >= LETHAL_POISON ||
    [...o.commanderDamage.values()].some((d) => d >= LETHAL_COMMANDER_DAMAGE)
  );
}

/** Pays `card` (or an amount of generic) from the pool, adding one-shot mana from the hand only when the
 * pool alone is short; the one-shot cards used are spent. Never uses `keep` (combo pieces). */
export function payWithOneShots(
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
