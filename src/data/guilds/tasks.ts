// War of the Guilds: the secret tasks. Every task is done within one of the player's own turns.
//
// Each row is [effort, text, ...options]. EFFORT is what keeps the guilds level with each other: four
// digits, 0 to 5, for
//   mana   0 none · 1 up to 3 · 2 up to 5 · 3 up to 8 · 4 up to 11 · 5 more
//   cards  how many particular cards it takes from the hand or the deck
//   board  how much must already be on the battlefield
//   risk   how easily opponents can stop it
// They add up to the task's score, which must fall in its level's band (BANDS). tasks.test.ts keeps every
// guild's average and spread at each level the same, so a new or reworded task needs an honest effort first.
//
// The amounts a task asks for (damage, mana, cards, spells, creatures) come from simulating the sample decks: see
// "Difficulty" in docs/changes/130_feature_guilds.md for the table, and take a new task's amount from it.
//
// Ids come from the position in each list (`rakdos-1-03`), and saved games and the "already seen" list hold
// them: add to the end of a list, and reword in place; never reorder or delete.
//
// A fifth-rank row is [effort, Rumour, text, ...options]. The Rumour is read aloud before the task that could win
// the game, so it is written for that one task: true, close enough for the table to defend against, and never
// giving away an amount or the target's name.
//
// Options: a trait the deck must have ("removal|bounce" = either), and `foes` = opponents still in the game.
// `{rival}` is replaced by the opponent chosen when the task is dealt.
import { GUILD_IDS, type GuildId, type Level, type Trait } from "./guilds";
import { GUILD_LATER } from "./tasks-guilds-later";
import { LATER_SHARED } from "./tasks-shared-later";

export interface Task {
  id: string;
  level: Level;
  /** Null for a task any player can be dealt. */
  guild: GuildId | null;
  text: string;
  /** What the table hears first. Fifth-rank tasks only. */
  rumour: string | null;
  effort: readonly [mana: number, cards: number, board: number, risk: number];
  score: number;
  needs: readonly Trait[];
  foes: number;
  rival: boolean;
}

export type TaskRow = readonly [effort: string, text: string, needs?: string, foes?: number];

export type FinalRow = readonly [
  effort: string,
  rumour: string,
  text: string,
  needs?: string,
  foes?: number,
];

/** The scores each level spans. */
export const BANDS: Readonly<Record<Level, readonly [low: number, high: number]>> = {
  1: [2, 4],
  2: [5, 7],
  3: [8, 10],
  4: [11, 13],
  5: [14, 16],
};

const tasks = (guild: GuildId | null, level: Level, list: readonly TaskRow[]): Task[] =>
  list.map(([effort, text, needs = "", foes = 1], i) => {
    const digits = [...effort].map(Number) as unknown as Task["effort"];
    return {
      id: `${guild ?? "shared"}-${level}-${String(i + 1).padStart(2, "0")}`,
      level,
      guild,
      text,
      rumour: null,
      effort: digits,
      score: digits.reduce((sum, n) => sum + n, 0),
      needs: needs ? (needs.split("|") as Trait[]) : [],
      foes,
      rival: text.includes("{rival}"),
    };
  });

const finals = (guild: GuildId | null, list: readonly FinalRow[]): Task[] =>
  tasks(
    guild,
    5,
    list.map(([effort, , ...rest]) => [effort, ...rest]),
  ).map((task, i) => ({ ...task, rumour: list[i]![1] }));

const SHARED_1: readonly TaskRow[] = [
  ["0011", "Attack the player with the most life."],
  ["0012", "Deal combat damage to a player."],
  ["0021", "Attack with two creatures that share a creature type.", "creatures"],
  ["0012", "Attack a player who controls no untapped creatures."],
  ["1011", "Attack with your commander."],
  ["2001", "Cast your commander."],
  ["1100", "Cast two spells."],
  ["2100", "Cast two spells that don't share a card type."],
  ["2000", "Cast a spell with mana value 4 or greater."],
  ["2000", "Spend five or more mana."],
  ["1100", "Draw a card, on top of your normal draw for the turn.", "draw"],
  ["2100", "Draw an extra card, then cast it.", "draw"],
  ["1100", "Play a land, then cast a creature spell.", "creatures"],
  ["1200", "Have two lands enter under your control.", "ramp"],
  ["1100", "Create a token.", "tokens|treasure"],
  ["2100", "Have two creatures enter under your control.", "creatures|tokens"],
  ["1101", "Destroy or exile a creature an opponent controls.", "removal"],
  ["1201", "Destroy or exile an opponent's artifact, enchantment or planeswalker.", "wreck"],
  ["0111", "Make one player lose 3 or more life."],
  ["0022", "Deal damage to two different players.", "", 2],
  ["0021", "Attack two different players.", "creatures", 2],
  ["0110", "Gain 3 or more life.", "life"],
  ["1011", "Attack with your most powerful creature."],
  ["1010", "Have a creature die."],
  ["1101", "Have a creature an opponent controls die.", "removal"],
  ["1100", "Put two or more cards into your graveyard."],
  [
    "1100",
    "Target a permanent an opponent controls with a spell or ability.",
    "removal|tapper|thief",
  ],
  ["1100", "Cast an instant or sorcery spell.", "spells"],
  ["1110", "Cast an artifact or enchantment spell, then attack."],
  ["0011", "Attack the player with the most cards in hand."],
  ["0012", "Attack the player who controls the most creatures."],
  ["0011", "Take revenge: attack the last player who attacked you, or anyone if nobody has."],
  ["0012", "Deal combat damage to the player who controls the most lands."],
  ["0022", "Deal combat damage to a player at least equal to the number of cards in their hand."],
  ["0022", "Deal combat damage to one player with two or more creatures.", "creatures"],
  ["3100", "Spend more mana than the number of lands you control."],
  ["2200", "Cast a spell before combat and another after it."],
  ["1110", "Cast a creature spell, then attack with a different creature.", "creatures"],
  ["1100", "Put a +1/+1 counter on a creature you control.", "counters"],
  ["1110", "Raise a creature's power by 2 or more.", "counters|gear"],
  ["0022", "Have an attacking creature of yours be blocked and survive."],
  [
    "1102",
    "Destroy, exile or bounce a permanent controlled by the player with the most life.",
    "removal|bounce",
  ],
  ["1200", "Return a card from your graveyard to your hand or the battlefield.", "grave"],
  ["1100", "Sacrifice a permanent.", "sac|treasure"],
  ["1111", "Make every opponent lose at least 1 life.", "drain|burn", 2],
  ["1101", "Tap an opponent's creature or stop it from blocking.", "tapper"],
  ["1200", "Cast a spell from somewhere other than your hand or the command zone.", "grave"],
  ["0200", "Scry or surveil.", "scry"],
  ["3100", "Cast a spell with greater mana value than every permanent you control."],
  ["1111", "Attach an Aura or Equipment to a creature, then attack with it.", "gear"],
  ["0012", "Attack, and lose no creatures in that combat."],
  ["1100", "Control four or more lands and end your turn with all of them tapped."],
];

const GUILD_1: Readonly<Record<GuildId, readonly TaskRow[]>> = {
  azorius: [
    ["0011", "Attack a player who controls more creatures than you do."],
    ["0020", "Attack, and leave at least one untapped creature behind to keep the peace."],
    ["1100", "Cast a spell that targets a permanent an opponent controls.", "removal|tapper"],
    ["1110", "Tap a creature an opponent controls, then attack that player.", "tapper"],
    ["1011", "Deal combat damage to a player with a creature with flying.", "flyers"],
    ["0012", "Attack the player who controls the most nonland permanents."],
    ["1110", "Cast a noncreature spell, then attack."],
    [
      "1201",
      "Exile a permanent an opponent controls or return it to its owner's hand.",
      "removal|bounce",
    ],
    ["0022", "Attack {rival} and lose no creatures in that combat."],
    ["1111", "Target a permanent {rival} controls, then attack them.", "removal|tapper"],
  ],
  dimir: [
    ["0011", "Deal combat damage to a player while attacking with exactly one creature."],
    ["1100", "Look at the top card of a library, or at an opponent's hand.", "scry|discard|mill"],
    ["1100", "Put a card from an opponent's hand or library into their graveyard.", "mill|discard"],
    ["1110", "Draw an extra card, then attack a player with fewer cards in hand than you.", "draw"],
    ["1111", "Deal combat damage to a player and draw an extra card, in either order.", "draw"],
    ["0012", "Attack a player and have at least one creature go unblocked."],
    [
      "1200",
      "End your turn with more cards in hand than you started it with, before your draw.",
      "draw",
    ],
    ["1011", "Cast a spell, then deal combat damage to a player."],
    ["0022", "Deal combat damage to {rival} with a creature with power 2 or less."],
    ["1201", "Put a card {rival} owns into their graveyard.", "mill|discard|removal"],
  ],
  rakdos: [
    ["0011", "Attack a player with more life than you."],
    ["0110", "Make any player lose 2 or more life. You count as a player."],
    ["0110", "Have a creature you control die."],
    ["1101", "Deal damage to a player without using an attacking creature.", "burn|drain"],
    ["1011", "Attack with a creature whose power is greater than its toughness."],
    ["1110", "Sacrifice a creature or an artifact.", "sac"],
    ["0111", "Lose life yourself, and make an opponent lose some too."],
    ["1012", "Deal combat damage to a player, then cast a spell after combat."],
    ["0112", "Make {rival} lose 4 or more life."],
    ["0022", "Attack {rival} with every creature that can, and with at least two."],
  ],
  gruul: [
    ["1010", "Attack with a creature with power 3 or greater."],
    ["0011", "Attack the player on your left. You know what they did."],
    ["2000", "Cast a creature spell with power 3 or greater.", "creatures"],
    ["1011", "Deal 4 or more combat damage to a player with a single creature."],
    ["0012", "Have a creature of yours deal damage to an opponent's creature."],
    ["1110", "Raise an attacking creature's power by 2 or more.", "counters|gear"],
    ["0111", "Have a land enter under your control, then attack."],
    ["1201", "Destroy an opponent's artifact, enchantment or land.", "wreck"],
    ["0112", "Deal combat damage to {rival} with your biggest creature."],
    ["0022", "Attack {rival} with more creatures than they have untapped."],
  ],
  selesnya: [
    ["0020", "Attack with a creature token, or with two creatures together."],
    ["1100", "Create a creature token.", "tokens"],
    ["0110", "Gain any amount of life.", "life"],
    ["1110", "Have a creature enter while you control two or more others.", "creatures|tokens"],
    [
      "1020",
      "Control more creatures than any single opponent when your turn ends.",
      "creatures|tokens",
    ],
    [
      "1110",
      "Put a counter on a creature or raise its power, then attack with it.",
      "counters|gear",
    ],
    ["0021", "Attack with creatures whose total power is 4 or more."],
    ["0022", "Attack {rival} with two or more creatures and have them all survive."],
    ["0022", "Attack {rival} while you control more creatures than they do."],
    ["1210", "Create a creature token, then attack with another creature.", "tokens"],
  ],
  orzhov: [
    ["1100", "Make an opponent lose life without attacking them.", "drain|burn"],
    ["0200", "Pay life or sacrifice a permanent. Every debt starts with a gesture."],
    ["0011", "Attack the player who controls the most artifacts. They can afford it."],
    ["1110", "End your turn with more life than you started it with.", "life|drain"],
    ["1101", "Make an opponent lose life and gain life yourself.", "drain|life"],
    ["1110", "Have a creature die while you control at least one other."],
    [
      "1200",
      "Create a Treasure, Clue, Food or Blood token, or a creature token.",
      "tokens|treasure",
    ],
    ["1111", "Make {rival} lose life at two separate moments."],
    ["0112", "Attack {rival}, then sacrifice a permanent or pay life."],
    [
      "1201",
      "Destroy or exile the creature with the greatest power your opponents control.",
      "removal",
    ],
  ],
  izzet: [
    ["2000", "Cast a noncreature spell with mana value 3 or greater."],
    ["1100", "Cast the card you drew most recently."],
    ["2000", "Spend four or more mana on noncreature spells."],
    ["2100", "Cast two spells with different mana values."],
    ["1110", "Cast an instant or sorcery spell, then attack.", "spells"],
    ["1200", "Discard a card and draw an extra card, in either order.", "draw|discard"],
    ["1200", "Cast a spell whose mana value equals the number of cards then left in your hand."],
    ["2200", "Cast two noncreature spells."],
    ["1201", "Target {rival}, or something they control, with a spell.", "removal|burn|bounce"],
    ["1012", "Cast a noncreature spell, then deal combat damage to {rival}."],
  ],
  golgari: [
    ["0110", "Put a creature card into any graveyard."],
    ["1100", "Put a card from your library into your graveyard.", "grave|mill"],
    ["0011", "Attack a player who controls an untapped creature."],
    [
      "1200",
      "Cast a creature spell with two or more creature cards in your graveyard.",
      "creatures",
    ],
    ["0112", "Have a creature of yours and an opponent's creature both die."],
    ["1200", "Use a card in a graveyard: cast it, exile it, return it or activate it.", "grave"],
    ["1110", "Have a creature die, and end your turn with no fewer creatures than you began."],
    ["1101", "Put an opponent's creature into its owner's graveyard.", "removal"],
    ["1201", "Have a creature {rival} controls die.", "removal"],
    ["0112", "Deal combat damage to {rival} with at least three cards in your graveyard."],
  ],
  boros: [
    ["1010", "Cast a spell before combat, then attack."],
    ["0011", "Attack with at least half of your creatures."],
    ["0011", "Attack a player nobody attacked on the turn before yours."],
    ["0030", "Attack with two creatures, and have them both survive.", "creatures|tokens"],
    ["0012", "Deal combat damage to a player with your weakest attacking creature."],
    ["1110", "Give an attacking creature a new ability or more power.", "gear|counters"],
    ["0021", "Attack with two creatures with different powers.", "creatures"],
    [
      "1111",
      "Attack with a creature that is enchanted, equipped or has a counter on it.",
      "gear|counters",
    ],
    ["0022", "Attack {rival} with two or more creatures and deal combat damage to them."],
    ["0022", "Attack {rival} and one other player in the same combat.", "creatures", 2],
  ],
  simic: [
    ["1100", "Put a counter of any kind on a permanent.", "counters"],
    ["1100", "Have two permanents enter under your control."],
    [
      "2000",
      "Cast a creature spell with greater power or toughness than any creature you control.",
      "creatures",
    ],
    ["1200", "Play a land and draw an extra card, in either order.", "draw"],
    [
      "1110",
      "Attack with a creature whose power is higher than the number printed on it.",
      "counters|gear",
    ],
    ["2100", "Cast a creature spell and a noncreature spell.", "creatures"],
    ["2100", "Have a land and two other permanents enter under your control."],
    ["1210", "Put counters on two creatures, or two counters on one creature.", "counters"],
    ["1021", "Control a bigger creature than any {rival} controls, then attack them with it."],
    ["1201", "Tap, bounce or take control of a creature {rival} controls.", "bounce|tapper|thief"],
  ],
  gateless: [
    ["1100", "Cast a colorless spell."],
    ["0110", "Activate an ability of an artifact.", "artifacts"],
    ["0011", "Attack a player who has pledged to a guild."],
    ["2100", "Cast an artifact spell with mana value 3 or greater.", "artifacts"],
    ["1020", "Attack with an artifact creature or an equipped creature."],
    ["3000", "Spend five or more mana on a single spell or ability."],
    ["1020", "Control three or more artifacts, then attack.", "artifacts"],
    ["0022", "Deal combat damage to an opponent whose rank is the highest among your opponents."],
    ["1021", "Attack {rival} with a colorless creature."],
    [
      "0121",
      "Attack {rival} and activate an ability of an artifact, in either order.",
      "artifacts",
    ],
  ],
};

export const TASKS: readonly Task[] = [
  ...tasks(null, 1, SHARED_1),
  ...Object.entries(GUILD_1).flatMap(([guild, list]) => tasks(guild as GuildId, 1, list)),
  ...([2, 3, 4] as const).flatMap((level) => [
    ...tasks(null, level, LATER_SHARED[level]),
    ...GUILD_IDS.flatMap((guild) => tasks(guild, level, GUILD_LATER[guild][level])),
  ]),
  ...finals(null, LATER_SHARED[5]),
  ...GUILD_IDS.flatMap((guild) => finals(guild, GUILD_LATER[guild][5])),
];

const byId = new Map(TASKS.map((task) => [task.id, task]));
export const taskById = (id: string): Task | undefined => byId.get(id);
