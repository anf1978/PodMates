// Deals a secret task: one the deck can attempt and the table hasn't seen, from the player's guild a little
// more often than not, leaning to the harder end of the level for the table's strongest decks and to the
// easier end for its weakest. Also picks rivals and Boons. Pure: the random source is passed in.
import { GUILD_BOONS, type BoonLevel, type GuildBoon } from "../../data/guilds/boons";
import { GUILDS, type GuildId, type Level, type Trait } from "../../data/guilds/guilds";
import { BANDS, TASKS, type Task } from "../../data/guilds/tasks";

/** Returns a number in [0, 1). */
export type Rng = () => number;

export const cryptoRng: Rng = () => {
  const value = new Uint32Array(1);
  crypto.getRandomValues(value);
  return (value[0] as number) / 2 ** 32;
};

export interface Dealt {
  id: string;
  /** The rival's seat, for a task that names one. */
  rival: number | null;
}

export interface DealRequest {
  guild: GuildId;
  level: Level;
  traits: readonly Trait[];
  /** How far the deck's Command Spark is above (or below) the average of the players still in. */
  sparkGap: number;
  /** The game turn: nobody is asked for a board on the first. */
  round: number;
  opponents: readonly { seat: number; guild: GuildId; targeted: number }[];
  /** Tasks already dealt to anyone in this game. */
  used: ReadonlySet<string>;
  /** Tasks this device dealt in earlier games, oldest first. */
  history: readonly string[];
}

const GUILD_CHANCE = 0.6;
const RIVAL_WEIGHT = 3;
/** A Spark gap past this counts no further. At the cap, the hardest tasks of a level are 8 times as
 * likely as its easiest; at a gap of 0.5, twice. */
const MAX_GAP = 1.5;

export function weighted<T>(items: readonly T[], weight: (item: T) => number, rng: Rng): T {
  let ticket = rng() * items.reduce((sum, item) => sum + weight(item), 0);
  for (const item of items) {
    ticket -= weight(item);
    if (ticket < 0) return item;
  }
  return items[items.length - 1] as T;
}

/** How a Spark gap bends the odds between a level's easier and harder tasks. */
export function strengthWeight(task: Pick<Task, "score" | "level">, sparkGap: number): number {
  const [low, high] = BANDS[task.level];
  const position = task.score - (low + high) / 2;
  return 2 ** (position * Math.max(-MAX_GAP, Math.min(MAX_GAP, sparkGap)));
}

/** Everything the player could be asked to do at this level. */
export function possible(r: DealRequest): Task[] {
  return TASKS.filter(
    (t) =>
      t.level === r.level &&
      (t.guild === null || t.guild === r.guild) &&
      (!t.needs.length || t.needs.some((need) => r.traits.includes(need))) &&
      r.opponents.length >= t.foes &&
      (r.round > 1 || t.effort[2] <= 1),
  );
}

function chooseRival(r: DealRequest, rng: Rng): number | null {
  if (!r.opponents.length) return null;
  const enemies = GUILDS[r.guild].rivals;
  // Another member of the same guild is a schism, as good a quarrel as any. A player already
  // named by someone else's task is a less likely pick, so nobody has the whole table on them.
  const hostile = (guild: GuildId): boolean => guild === r.guild || enemies.includes(guild);
  return weighted(
    r.opponents,
    (o) => (hostile(o.guild) ? RIVAL_WEIGHT : 1) / (1 + 2 * o.targeted),
    rng,
  ).seat;
}

export function dealTask(r: DealRequest, rng: Rng): Dealt {
  const all = possible(r);
  const unused = all.filter((t) => !r.used.has(t.id));
  const seen = new Map(r.history.map((id, i) => [id, i]));
  let pool = unused.filter((t) => !seen.has(t.id));
  // Every task seen in earlier games: the ones from longest ago come round first.
  if (!pool.length)
    pool = unused.sort((a, b) => (seen.get(a.id) ?? 0) - (seen.get(b.id) ?? 0)).slice(0, 5);
  if (!pool.length) pool = all;
  const own = pool.filter((t) => t.guild);
  const shared = pool.filter((t) => !t.guild);
  const side = own.length && (!shared.length || rng() < GUILD_CHANCE) ? own : shared;
  const task = weighted(side, (t) => strengthWeight(t, r.sparkGap), rng);
  return { id: task.id, rival: task.rival ? chooseRival(r, rng) : null };
}

/** A Boon for completing a task of `level` the player hasn't had this game, half the time their guild's. */
export function drawGuildBoon(
  level: BoonLevel,
  guild: GuildId,
  used: ReadonlySet<string>,
  rng: Rng,
): GuildBoon {
  const all = GUILD_BOONS.filter((b) => b.level === level && (!b.guild || b.guild === guild));
  const fresh = all.filter((b) => !used.has(b.id));
  const pool = fresh.length ? fresh : all;
  const own = pool.filter((b) => b.guild);
  const shared = pool.filter((b) => !b.guild);
  const side = own.length && (!shared.length || rng() < 0.5) ? own : shared;
  return weighted(side, () => 1, rng);
}
