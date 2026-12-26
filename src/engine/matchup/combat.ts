// Matchup simulator: combat. Fixed, simple rules applied the same to both sides.
//   Attacking: evasive creatures always attack; the rest attack when the attacker's ready power is at
//   least three quarters of the defender's untapped power, or when no single untapped blocker could kill
//   them. Attackers tap, so they cannot block on the opponent's next turn.
//   Blocking: each untapped defender blocks at most one non-evasive attacker, biggest attackers first,
//   preferring a blocker that kills it and survives, then an even trade, and chump-blocks only when the
//   unblocked damage would be lethal.
//   Damage: blocked creatures deal damage to each other (a creature dies when it takes at least its
//   toughness, unless it is indestructible); unblocked attackers hit the player, twice with double strike.
//   No first strike, trample over blockers, deathtouch or lifelink.
import type { MatchCard } from "./cards.ts";

export interface Creature {
  card: MatchCard;
  power: number;
  toughness: number;
  evasive: boolean;
  doubleStrike: boolean;
  /** Arrived this turn and has no haste. */
  sick: boolean;
  tapped: boolean;
  isCommander: boolean;
  /** Auras and Equipment on it. */
  attached: number;
}

const total = (list: readonly Creature[]) => list.reduce((s, c) => s + c.power, 0);
/** What it deals to a player when nothing blocks it. */
export const hit = (c: Creature) => c.power * (c.doubleStrike ? 2 : 1);
const hits = (list: readonly Creature[]) => list.reduce((s, c) => s + hit(c), 0);

export interface CombatResult {
  damage: number;
  /** The attackers that dealt it. */
  unblocked: Creature[];
  /** Creatures of each side that died. */
  attackerLosses: Creature[];
  defenderLosses: Creature[];
}

export function chooseAttackers(
  mine: readonly Creature[],
  theirs: readonly Creature[],
): Creature[] {
  const ready = mine.filter((c) => !c.sick && !c.tapped && c.power > 0);
  const blockers = theirs.filter((c) => !c.tapped);
  const ahead = total(ready) >= total(blockers) * 0.75;
  return ready.filter((c) => c.evasive || ahead || !blockers.some((b) => b.power >= c.toughness));
}

const survives = (c: Creature, damage: number) =>
  c.toughness > damage || !!c.card.powers?.indestructible;

export function resolveCombat(
  attackers: readonly Creature[],
  defenders: readonly Creature[],
  defenderLife: number,
): CombatResult {
  const available = defenders.filter((d) => !d.tapped);
  const used = new Set<Creature>();
  const blocks = new Map<Creature, Creature>();
  const sorted = attackers.slice().sort((a, b) => b.power - a.power);
  for (const a of sorted) {
    if (a.evasive) continue;
    const free = available.filter((d) => !used.has(d));
    const kills = (d: Creature) => !survives(a, d.power);
    const best =
      free.find((d) => kills(d) && survives(d, a.power)) ||
      free.find((d) => kills(d) && a.power >= d.power) ||
      free.find((d) => survives(d, a.power));
    if (best) {
      used.add(best);
      blocks.set(a, best);
    }
  }
  // Chump-block only to survive.
  let unblocked = sorted.filter((a) => !blocks.has(a));
  if (hits(unblocked) >= defenderLife) {
    for (const a of unblocked.filter((x) => !x.evasive)) {
      const chump = available.filter((d) => !used.has(d)).sort((x, y) => x.power - y.power)[0];
      if (!chump) break;
      used.add(chump);
      blocks.set(a, chump);
      unblocked = unblocked.filter((x) => x !== a);
      if (hits(unblocked) < defenderLife) break;
    }
  }
  const attackerLosses: Creature[] = [];
  const defenderLosses: Creature[] = [];
  for (const [a, d] of blocks) {
    if (!survives(a, d.power)) attackerLosses.push(a);
    if (!survives(d, a.power)) defenderLosses.push(d);
  }
  return { damage: hits(unblocked), unblocked, attackerLosses, defenderLosses };
}
