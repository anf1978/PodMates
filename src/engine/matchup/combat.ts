// Matchup simulator: combat. Fixed, simple rules applied the same to both sides.
//   Attacking: evasive creatures always attack; the rest attack when the attacker's ready power is at
//   least three quarters of the defender's untapped power, or when no single untapped blocker could kill
//   them. Attackers
//   tap, so they cannot block on the opponent's next turn.
//   Blocking: each untapped defender blocks at most one non-evasive attacker, biggest attackers first,
//   preferring a blocker that kills it and survives, then an even trade, and chump-blocks only when the
//   unblocked damage would be lethal.
//   Damage: blocked creatures deal damage to each other (a creature dies when it takes at least its
//   toughness); unblocked attackers hit the player. No first strike, trample, deathtouch or lifelink.
import type { MatchCard } from "./cards.ts";

export interface Creature {
  card: MatchCard;
  power: number;
  toughness: number;
  evasive: boolean;
  /** Arrived this turn and has no haste. */
  sick: boolean;
  tapped: boolean;
  isCommander: boolean;
}

const total = (list: readonly Creature[]) => list.reduce((s, c) => s + c.power, 0);

export interface CombatResult {
  damage: number;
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
    const kills = (d: Creature) => d.power >= a.toughness;
    const survives = (d: Creature) => d.toughness > a.power;
    const best =
      free.find((d) => kills(d) && survives(d)) ||
      free.find((d) => kills(d) && a.power >= d.power) ||
      free.find((d) => survives(d));
    if (best) {
      used.add(best);
      blocks.set(a, best);
    }
  }
  // Chump-block only to survive.
  let unblocked = sorted.filter((a) => !blocks.has(a));
  if (total(unblocked) >= defenderLife) {
    for (const a of unblocked.filter((x) => !x.evasive)) {
      const chump = available.filter((d) => !used.has(d)).sort((x, y) => x.power - y.power)[0];
      if (!chump) break;
      used.add(chump);
      blocks.set(a, chump);
      unblocked = unblocked.filter((x) => x !== a);
      if (total(unblocked) < defenderLife) break;
    }
  }
  const attackerLosses: Creature[] = [];
  const defenderLosses: Creature[] = [];
  for (const [a, d] of blocks) {
    if (d.power >= a.toughness) attackerLosses.push(a);
    if (a.power >= d.toughness) defenderLosses.push(d);
  }
  return { damage: total(unblocked), attackerLosses, defenderLosses };
}
