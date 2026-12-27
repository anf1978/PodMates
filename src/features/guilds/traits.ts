// What a deck can do, read from its analysis and card texts, so nobody is dealt a task their deck can't
// attempt; and the guilds a deck may pledge to. Pure. The thresholds are generous: a trait means "expect to
// draw one of these in a game", not "this is the deck's plan".
import type { CardRecord } from "../../cards/tuple";
import { cardAnswers, type DeckAnalysis } from "../../engine";
import { GUILD_IDS, GUILDS, type GuildId, type Trait } from "../../data/guilds/guilds";

type Numbers = Pick<
  DeckAnalysis,
  | "ramp"
  | "draw"
  | "discard"
  | "sacOutlets"
  | "reanimate"
  | "burnFaceCount"
  | "auraCount"
  | "equipmentCount"
> & {
  millOpponentCount: number;
  millSelfCount: number;
  themes: DeckAnalysis["themes"];
  typeFrequency: Readonly<Record<string, number>>;
};

const TEXTS: Partial<Record<Trait, readonly [pattern: RegExp, atLeast: number]>> = {
  tapper: [/\btap (?:up to \w+ )?(?:another )?target|can't (?:attack or )?block\b|detain/, 3],
  thief: [/gain control of (?:up to \w+ )?(?:another )?target/, 3],
  bounce: [
    /return (?:up to \w+ )?(?:another )?target [^.]*to its owner's hand|return (?:all|each) [^.]*owners?'? hands?/,
    3,
  ],
  scry: [/\b(?:scry|surveil)\b|look at the top/, 4],
  treasure: [/\b(?:treasure|clue|food|blood) tokens?\b|\binvestigate\b/, 4],
};

export function deckTraits(agg: Numbers, cards: readonly CardRecord[]): Trait[] {
  const found = new Set<Trait>();
  const when = (trait: Trait, yes: boolean): void => void (yes && found.add(trait));
  const types = (type: string): number => agg.typeFrequency[type] ?? 0;
  const texts = cards.map((card) => (card.o || "").toLowerCase());
  const answers = cards.map(cardAnswers);
  const answering = (kinds: readonly string[]): number =>
    answers.filter((kind) => kind.some((k) => kinds.includes(k))).length;

  when("creatures", types("Creature") >= 14 || agg.themes.tokens >= 10);
  when(
    "flyers",
    cards.filter((c) => /creature/i.test(c.t) && /\bflying\b/i.test(c.o || "")).length >= 6,
  );
  when("removal", answering(["creature"]) >= 6);
  when("wreck", answering(["artifact", "enchantment", "planeswalker"]) >= 4);
  when("spells", types("Instant") + types("Sorcery") >= 14);
  when("draw", agg.draw >= 8);
  when("mill", agg.millOpponentCount >= 3);
  when("discard", agg.discard >= 3);
  when("sac", agg.sacOutlets >= 3);
  when("grave", agg.themes.graveyard >= 6 || agg.reanimate >= 3 || agg.millSelfCount >= 4);
  when("burn", agg.burnFaceCount >= 4);
  when("drain", agg.themes.drain >= 4);
  when("life", agg.themes.lifegain >= 5);
  when("tokens", agg.themes.tokens >= 7);
  when("counters", agg.themes.counters >= 7);
  when("gear", agg.auraCount + agg.equipmentCount >= 5);
  when("artifacts", types("Artifact") >= 12);
  when("ramp", agg.ramp >= 8);
  // For the tasks that ask for a great deal of one thing. Each is met by about three in ten of the sample decks.
  const spells = cards.filter((c) => !/\bland\b/i.test(c.t));
  when("wide", types("Creature") >= 36 || agg.themes.tokens >= 14);
  when("mighty", spells.filter((c) => Number(c.pw) >= 5).length >= 7);
  when("costly", spells.filter((c) => c.m >= 7).length >= 6);
  when("flurry", spells.filter((c) => c.m <= 2).length >= 21);
  for (const [trait, [pattern, atLeast]] of Object.entries(TEXTS))
    when(trait as Trait, texts.filter((text) => pattern.test(text)).length >= atLeast);
  return [...found];
}

/** The guilds a deck of these colours may pledge to: both of a guild's colours, or for a mono-coloured deck
 * any guild with its colour. A colourless deck is Gateless. */
export function guildsFor(colors: string): GuildId[] {
  const mine = [...new Set(colors)].filter((c) => "WUBRG".includes(c));
  if (!mine.length) return ["gateless"];
  return GUILD_IDS.filter((id) => {
    const theirs = [...GUILDS[id].colors];
    if (!theirs.length) return false;
    return mine.length === 1
      ? theirs.includes(mine[0] as string)
      : theirs.every((c) => mine.includes(c));
  });
}

/** Nearly every Commander deck has these, so they say little about which guild it plays like. */
const COMMON: readonly Trait[] = ["creatures", "draw", "ramp", "removal", "wreck"];

/** The pledge suggested first: the guild whose style the deck matches best (first in the list on a tie). */
export function suggestGuild(colors: string, traits: readonly Trait[]): GuildId {
  // A guild's first traits say most about it.
  const fit = (id: GuildId): number =>
    GUILDS[id].fits.reduce(
      (sum, t, i) => sum + (traits.includes(t) ? (COMMON.includes(t) ? 1 : 4 - i) : 0),
      0,
    );
  return guildsFor(colors).reduce((best, id) => (fit(id) > fit(best) ? id : best));
}
