// War of the Guilds: the secret tasks. Every task is done within one of the player's own turns.
//
// Each row is [effort, tell, text, ...options]. EFFORT is what keeps the guilds level with each other: four
// digits, 0 to 5, for
//   mana   0 none · 1 up to 3 · 2 up to 6 · 3 up to 9 · 4 up to 15 · 5 more
//   cards  how many particular cards it takes from the hand or the deck
//   board  how much must already be on the battlefield
//   risk   how easily opponents can stop it
// They add up to the task's score, which must fall in its level's band (BANDS). tasks.test.ts keeps every
// guild's average and spread at each level the same, so a new or reworded task needs an honest effort first.
//
// Ids come from the position in each list (`rakdos-1-03`), and saved games and the "already seen" list hold
// them: add to the end of a list, and reword in place; never reorder or delete.
//
// Options: a trait the deck must have ("removal|bounce" = either), and `foes` = opponents still in the game.
// `{rival}` is replaced by the opponent chosen when the task is dealt.
import type { GuildId, Level, Trait } from "./guilds";
import type { Tell } from "./rumours";
import { LATER_SHARED, RAKDOS_LATER } from "./tasks-later";

export interface Task {
  id: string;
  level: Level;
  /** Null for a task any player can be dealt. */
  guild: GuildId | null;
  text: string;
  tell: Tell;
  effort: readonly [mana: number, cards: number, board: number, risk: number];
  score: number;
  needs: readonly Trait[];
  foes: number;
  rival: boolean;
}

export type TaskRow = readonly [
  effort: string,
  tell: Tell,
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
  list.map(([effort, tell, text, needs = "", foes = 1], i) => {
    const digits = [...effort].map(Number) as unknown as Task["effort"];
    return {
      id: `${guild ?? "shared"}-${level}-${String(i + 1).padStart(2, "0")}`,
      level,
      guild,
      text,
      tell,
      effort: digits,
      score: digits.reduce((sum, n) => sum + n, 0),
      needs: needs ? (needs.split("|") as Trait[]) : [],
      foes,
      rival: text.includes("{rival}"),
    };
  });

const SHARED_1: readonly TaskRow[] = [
  ["0011", "swing", "Attack the player with the most life."],
  ["0012", "hit", "Deal combat damage to a player."],
  ["0021", "swing", "Attack with two creatures that share a creature type.", "creatures"],
  ["0012", "swing", "Attack a player who controls no untapped creatures."],
  ["1011", "swing", "Attack with your commander."],
  ["2001", "cast", "Cast your commander."],
  ["1100", "cast", "Cast two spells."],
  ["2100", "cast", "Cast two spells that don't share a card type."],
  ["2000", "cast", "Cast a spell with mana value 4 or greater."],
  ["2000", "mana", "Spend five or more mana."],
  ["1100", "draw", "Draw a card, on top of your normal draw for the turn.", "draw"],
  ["2100", "draw", "Draw two cards, on top of your normal draw for the turn.", "draw"],
  ["1100", "land", "Play a land, then cast a creature spell.", "creatures"],
  ["1200", "land", "Have two lands enter under your control.", "ramp"],
  ["1100", "make", "Create a token.", "tokens|treasure"],
  ["2100", "make", "Have two creatures enter under your control.", "creatures|tokens"],
  ["1101", "ruin", "Destroy or exile a creature an opponent controls.", "removal"],
  [
    "1201",
    "ruin",
    "Destroy or exile an opponent's artifact, enchantment or planeswalker.",
    "wreck",
  ],
  ["0111", "bleed", "Make one player lose 3 or more life."],
  ["0022", "many", "Deal damage to two different players.", "", 2],
  ["0021", "many", "Attack two different players.", "creatures", 2],
  ["0110", "heal", "Gain 3 or more life.", "life"],
  ["1011", "swing", "Attack with your most powerful creature."],
  ["1010", "die", "Have a creature die."],
  ["1101", "die", "Have a creature an opponent controls die.", "removal"],
  ["1100", "grave", "Put two or more cards into your graveyard."],
  [
    "1100",
    "bind",
    "Target a permanent an opponent controls with a spell or ability.",
    "removal|tapper|thief",
  ],
  ["1100", "cast", "Cast an instant or sorcery spell.", "spells"],
  ["1110", "swing", "Cast an artifact or enchantment spell, then attack."],
  ["0011", "swing", "Attack the player with the most cards in hand."],
  ["0012", "swing", "Attack the player who controls the most creatures."],
  [
    "0011",
    "swing",
    "Take revenge: attack the last player who attacked you, or anyone if nobody has.",
  ],
  ["0012", "hit", "Deal combat damage to the player who controls the most lands."],
  [
    "0022",
    "hit",
    "Deal combat damage to a player at least equal to the number of cards in their hand.",
  ],
  ["0022", "hit", "Deal combat damage to one player with two or more creatures.", "creatures"],
  ["3100", "mana", "Spend more mana than the number of lands you control."],
  ["2200", "cast", "Cast a spell before combat and another after it."],
  ["1110", "swing", "Cast a creature spell, then attack with a different creature.", "creatures"],
  ["1100", "swell", "Put a +1/+1 counter on a creature you control.", "counters"],
  ["1110", "swell", "Raise a creature's power by 2 or more.", "counters|gear"],
  ["0022", "clash", "Have an attacking creature of yours be blocked and survive."],
  [
    "1102",
    "ruin",
    "Destroy, exile or bounce a permanent controlled by the player with the most life.",
    "removal|bounce",
  ],
  ["1200", "grave", "Return a card from your graveyard to your hand or the battlefield.", "grave"],
  ["1100", "cost", "Sacrifice a permanent.", "sac|treasure"],
  ["1111", "many", "Make every opponent lose at least 1 life.", "drain|burn", 2],
  ["1101", "bind", "Tap an opponent's creature or stop it from blocking.", "tapper"],
  [
    "1200",
    "cast",
    "Cast a spell from somewhere other than your hand or the command zone.",
    "grave",
  ],
  ["0200", "draw", "Scry or surveil.", "scry"],
  ["3100", "cast", "Cast a spell with greater mana value than every permanent you control."],
  ["1111", "swing", "Attach an Aura or Equipment to a creature, then attack with it.", "gear"],
  ["0012", "swing", "Attack, and lose no creatures in that combat."],
  ["1100", "mana", "Control four or more lands and end your turn with all of them tapped."],
];

const GUILD_1: Readonly<Record<GuildId, readonly TaskRow[]>> = {
  azorius: [
    ["0011", "swing", "Attack a player who controls more creatures than you do."],
    ["0020", "swing", "Attack, and leave at least one untapped creature behind to keep the peace."],
    [
      "1100",
      "bind",
      "Cast a spell that targets a permanent an opponent controls.",
      "removal|tapper",
    ],
    ["1110", "bind", "Tap a creature an opponent controls, then attack that player.", "tapper"],
    ["1011", "hit", "Deal combat damage to a player with a creature with flying.", "flyers"],
    ["0012", "swing", "Attack the player who controls the most nonland permanents."],
    ["1110", "swing", "Cast a noncreature spell, then attack."],
    [
      "1201",
      "ruin",
      "Exile a permanent an opponent controls or return it to its owner's hand.",
      "removal|bounce",
    ],
    ["0022", "clash", "Attack {rival} and lose no creatures in that combat."],
    ["1111", "bind", "Target a permanent {rival} controls, then attack them.", "removal|tapper"],
  ],
  dimir: [
    ["0011", "hit", "Deal combat damage to a player while attacking with exactly one creature."],
    [
      "1100",
      "draw",
      "Look at the top card of a library, or at an opponent's hand.",
      "scry|discard|mill",
    ],
    [
      "1100",
      "grave",
      "Put a card from an opponent's hand or library into their graveyard.",
      "mill|discard",
    ],
    [
      "1110",
      "draw",
      "Draw an extra card, then attack a player with fewer cards in hand than you.",
      "draw",
    ],
    [
      "1111",
      "hit",
      "Deal combat damage to a player and draw an extra card, in either order.",
      "draw",
    ],
    ["0012", "clash", "Attack a player and have at least one creature go unblocked."],
    [
      "1200",
      "draw",
      "End your turn with more cards in hand than you started it with, before your draw.",
      "draw",
    ],
    ["1011", "hit", "Cast a spell, then deal combat damage to a player."],
    ["0022", "hit", "Deal combat damage to {rival} with a creature with power 2 or less."],
    ["1201", "grave", "Put a card {rival} owns into their graveyard.", "mill|discard|removal"],
  ],
  rakdos: [
    ["0011", "swing", "Attack a player with more life than you."],
    ["0110", "bleed", "Make any player lose 2 or more life. You count as a player."],
    ["0110", "die", "Have a creature you control die."],
    ["1101", "bleed", "Deal damage to a player without using an attacking creature.", "burn|drain"],
    ["1011", "swing", "Attack with a creature whose power is greater than its toughness."],
    ["1110", "cost", "Sacrifice a creature or an artifact.", "sac"],
    ["0111", "bleed", "Lose life yourself, and make an opponent lose some too."],
    ["1012", "hit", "Deal combat damage to a player, then cast a spell after combat."],
    ["0112", "bleed", "Make {rival} lose 4 or more life."],
    ["0022", "swing", "Attack {rival} with every creature that can, and with at least two."],
  ],
  gruul: [
    ["1010", "swing", "Attack with a creature with power 3 or greater."],
    ["0011", "swing", "Attack the player on your left. You know what they did."],
    ["2000", "cast", "Cast a creature spell with power 3 or greater.", "creatures"],
    ["1011", "hit", "Deal 4 or more combat damage to a player with a single creature."],
    ["0012", "clash", "Have a creature of yours deal damage to an opponent's creature."],
    ["1110", "swell", "Raise an attacking creature's power by 2 or more.", "counters|gear"],
    ["0111", "land", "Have a land enter under your control, then attack."],
    ["1201", "ruin", "Destroy an opponent's artifact, enchantment or land.", "wreck"],
    ["0112", "hit", "Deal combat damage to {rival} with your biggest creature."],
    ["0022", "swing", "Attack {rival} with more creatures than they have untapped."],
  ],
  selesnya: [
    ["0020", "swing", "Attack with a creature token, or with two creatures together."],
    ["1100", "make", "Create a creature token.", "tokens"],
    ["0110", "heal", "Gain any amount of life.", "life"],
    [
      "1110",
      "make",
      "Have a creature enter while you control two or more others.",
      "creatures|tokens",
    ],
    [
      "1020",
      "swell",
      "Control more creatures than any single opponent when your turn ends.",
      "creatures|tokens",
    ],
    [
      "1110",
      "swell",
      "Put a counter on a creature or raise its power, then attack with it.",
      "counters|gear",
    ],
    ["0021", "swing", "Attack with creatures whose total power is 6 or more."],
    ["0022", "clash", "Attack {rival} with two or more creatures and have them all survive."],
    ["0022", "swing", "Attack {rival} while you control more creatures than they do."],
    ["2200", "make", "Create two or more creature tokens.", "tokens"],
  ],
  orzhov: [
    ["1100", "bleed", "Make an opponent lose life without attacking them.", "drain|burn"],
    ["0200", "cost", "Pay life or sacrifice a permanent. Every debt starts with a gesture."],
    ["0011", "swing", "Attack the player who controls the most artifacts. They can afford it."],
    ["1110", "heal", "End your turn with more life than you started it with.", "life|drain"],
    ["1101", "bleed", "Make an opponent lose life and gain life yourself.", "drain|life"],
    ["1110", "die", "Have a creature die while you control at least one other."],
    [
      "1200",
      "make",
      "Create a Treasure, Clue, Food or Blood token, or a creature token.",
      "tokens|treasure",
    ],
    ["1111", "bleed", "Make {rival} lose life at two separate moments."],
    ["0112", "swing", "Attack {rival}, then sacrifice a permanent or pay life."],
    [
      "1201",
      "ruin",
      "Destroy or exile the creature with the greatest power your opponents control.",
      "removal",
    ],
  ],
  izzet: [
    ["2000", "cast", "Cast a noncreature spell with mana value 3 or greater."],
    ["1100", "cast", "Cast the card you drew most recently."],
    ["2000", "mana", "Spend four or more mana on noncreature spells."],
    ["2100", "cast", "Cast two spells with different mana values."],
    ["1110", "swing", "Cast an instant or sorcery spell, then attack.", "spells"],
    ["1200", "draw", "Discard a card and draw an extra card, in either order.", "draw|discard"],
    [
      "1200",
      "cast",
      "Cast a spell whose mana value equals the number of cards then left in your hand.",
    ],
    ["2200", "cast", "Cast two noncreature spells."],
    [
      "1201",
      "bind",
      "Target {rival}, or something they control, with a spell.",
      "removal|burn|bounce",
    ],
    ["1012", "hit", "Cast a noncreature spell, then deal combat damage to {rival}."],
  ],
  golgari: [
    ["0110", "grave", "Put a creature card into any graveyard."],
    ["1100", "grave", "Put a card from your library into your graveyard.", "grave|mill"],
    ["0011", "swing", "Attack a player who controls an untapped creature."],
    [
      "1200",
      "cast",
      "Cast a creature spell with two or more creature cards in your graveyard.",
      "creatures",
    ],
    ["0112", "die", "Have a creature of yours and an opponent's creature both die."],
    [
      "1200",
      "grave",
      "Use a card in a graveyard: cast it, exile it, return it or activate it.",
      "grave",
    ],
    [
      "1110",
      "die",
      "Have a creature die, and end your turn with no fewer creatures than you began.",
    ],
    ["1101", "die", "Put an opponent's creature into its owner's graveyard.", "removal"],
    ["1201", "die", "Have a creature {rival} controls die.", "removal"],
    ["0112", "hit", "Deal combat damage to {rival} with at least three cards in your graveyard."],
  ],
  boros: [
    ["1010", "swing", "Cast a spell before combat, then attack."],
    ["0011", "swing", "Attack with at least half of your creatures."],
    ["0011", "swing", "Attack a player nobody attacked on the turn before yours."],
    ["0030", "swing", "Attack with three or more creatures.", "creatures|tokens"],
    ["0012", "hit", "Deal 3 or more combat damage to one player."],
    ["1110", "swell", "Give an attacking creature a new ability or more power.", "gear|counters"],
    ["0021", "swing", "Attack with two creatures with different powers.", "creatures"],
    [
      "1111",
      "swing",
      "Attack with a creature that is enchanted, equipped or has a counter on it.",
      "gear|counters",
    ],
    ["0022", "hit", "Attack {rival} with two or more creatures and deal combat damage to them."],
    ["0022", "many", "Attack {rival} and one other player in the same combat.", "creatures", 2],
  ],
  simic: [
    ["1100", "swell", "Put a counter of any kind on a permanent.", "counters"],
    ["1100", "make", "Have two permanents enter under your control."],
    [
      "2000",
      "cast",
      "Cast a creature spell with greater power or toughness than any creature you control.",
      "creatures",
    ],
    ["1200", "land", "Play a land and draw an extra card, in either order.", "draw"],
    [
      "1110",
      "swell",
      "Attack with a creature whose power is higher than the number printed on it.",
      "counters|gear",
    ],
    ["2100", "cast", "Cast a creature spell and a noncreature spell.", "creatures"],
    ["2100", "make", "Have a land and two other permanents enter under your control."],
    [
      "1210",
      "swell",
      "Put counters on two creatures, or two counters on one creature.",
      "counters",
    ],
    [
      "1021",
      "swing",
      "Control a bigger creature than any {rival} controls, then attack them with it.",
    ],
    [
      "1201",
      "bind",
      "Tap, bounce or take control of a creature {rival} controls.",
      "bounce|tapper|thief",
    ],
  ],
  gateless: [
    ["1100", "cast", "Cast a colorless spell."],
    ["0110", "tool", "Activate an ability of an artifact.", "artifacts"],
    ["0011", "swing", "Attack a player who has pledged to a guild."],
    ["2100", "cast", "Cast an artifact spell with mana value 3 or greater.", "artifacts"],
    ["1020", "swing", "Attack with an artifact creature or an equipped creature."],
    ["3000", "mana", "Spend six or more mana on a single spell or ability."],
    ["1020", "swing", "Control three or more artifacts, then attack.", "artifacts"],
    [
      "0022",
      "hit",
      "Deal combat damage to an opponent whose rank is the highest among your opponents.",
    ],
    ["1021", "swing", "Attack {rival} with a colorless creature."],
    [
      "0121",
      "swing",
      "Attack {rival} and activate an ability of an artifact, in either order.",
      "artifacts",
    ],
  ],
};

export const TASKS: readonly Task[] = [
  ...tasks(null, 1, SHARED_1),
  ...Object.entries(GUILD_1).flatMap(([guild, list]) => tasks(guild as GuildId, 1, list)),
  ...([2, 3, 4, 5] as const).flatMap((level) => [
    ...tasks(null, level, LATER_SHARED[level]),
    ...tasks("rakdos", level, RAKDOS_LATER[level]),
  ]),
];

const byId = new Map(TASKS.map((task) => [task.id, task]));
export const taskById = (id: string): Task | undefined => byId.get(id);
