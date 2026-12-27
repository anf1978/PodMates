// War of the Guilds: the ten guilds and the Gateless. Each guild has its own words for everything a player
// reads (a task, success, failure, the bank, the ranks), so no two players' screens sound alike.

export const GUILD_IDS = [
  "azorius",
  "dimir",
  "rakdos",
  "gruul",
  "selesnya",
  "orzhov",
  "izzet",
  "golgari",
  "boros",
  "simic",
  "gateless",
] as const;
export type GuildId = (typeof GUILD_IDS)[number];

export type Level = 1 | 2 | 3 | 4 | 5;
export const LEVELS: readonly Level[] = [1, 2, 3, 4, 5];

/** What a deck can do, read from its cards (features/guilds/traits.ts). A task or a guild may ask for one. */
export type Trait =
  | "creatures"
  | "flyers"
  | "removal"
  | "wreck"
  | "tapper"
  | "thief"
  | "bounce"
  | "spells"
  | "draw"
  | "scry"
  | "mill"
  | "discard"
  | "sac"
  | "grave"
  | "burn"
  | "drain"
  | "life"
  | "tokens"
  | "treasure"
  | "counters"
  | "gear"
  | "artifacts"
  | "ramp";

export interface Guild {
  id: GuildId;
  name: string;
  /** Its two colours; empty for the Gateless. */
  colors: string;
  motto: string;
  /** What a task is called, with its article: "an Edict". */
  task: string;
  /** What the secret is written on. */
  scroll: string;
  done: string;
  failed: string;
  change: string;
  hold: string;
  bank: string;
  /** Before the clue in the third Rumour. */
  opener: string;
  /** Names for levels 1–5, then for the winner. */
  ranks: readonly [string, string, string, string, string, string];
  /** Deck traits that suit the guild: the pledge suggested at setup. */
  fits: readonly Trait[];
  /** Traditional enemies, preferred as rivals. */
  rivals: readonly GuildId[];
}

export const GUILDS: Readonly<Record<GuildId, Guild>> = {
  azorius: {
    id: "azorius",
    name: "Azorius",
    colors: "WU",
    motto: "Nobody is above the law. Some are simply behind on it.",
    task: "an Edict",
    scroll: "stamped writ",
    done: "Law Upheld",
    failed: "Case Dismissed",
    change: "Lodge an Appeal",
    hold: "Adjourn",
    bank: "The Archive",
    opener: "From the public notices:",
    ranks: ["Clerk", "Bailiff", "Magistrate", "Arbiter", "High Judge", "Grand Arbiter"],
    fits: ["flyers", "tapper", "bounce", "draw"],
    rivals: ["gruul", "rakdos", "izzet"],
  },
  dimir: {
    id: "dimir",
    name: "Dimir",
    colors: "UB",
    motto: "There is no such guild. Ask anyone.",
    task: "a Secret",
    scroll: "coded letter",
    done: "It Never Happened",
    failed: "Cover Blown",
    change: "Burn the Letter",
    hold: "Stay in the Shadows",
    bank: "The Vault",
    opener: "An intercepted message:",
    ranks: ["Informant", "Pickpocket", "Infiltrator", "Mind Thief", "Spymaster", "Nobody at All"],
    fits: ["mill", "discard", "thief", "scry"],
    rivals: ["azorius", "selesnya", "boros"],
  },
  rakdos: {
    id: "rakdos",
    name: "Rakdos",
    colors: "BR",
    motto: "If nobody is screaming, nobody is having fun.",
    task: "an Act",
    scroll: "playbill",
    done: "Take a Bow",
    failed: "Booed Off",
    change: "Rewrite the Act",
    hold: "Keep Them Waiting",
    bank: "Backstage",
    opener: "Scrawled on the back of a ticket:",
    ranks: ["Heckler", "Fire-Eater", "Knife Juggler", "Ringleader", "Headliner", "Blood Witch"],
    fits: ["sac", "burn", "drain", "discard"],
    rivals: ["azorius", "selesnya", "boros"],
  },
  gruul: {
    id: "gruul",
    name: "Gruul",
    colors: "RG",
    motto: "City bad. Smash city.",
    task: "a Dare",
    scroll: "cave painting",
    done: "SMASHED IT",
    failed: "Got Smashed",
    change: "Dare Me Harder",
    hold: "Crack Knuckles",
    bank: "The Hoard",
    opener: "Scratched into a wall:",
    ranks: ["Brawler", "Wrecker", "Rager", "Clan Champion", "Warchief", "End of the City"],
    fits: ["ramp", "wreck", "creatures", "burn"],
    rivals: ["azorius", "orzhov", "izzet"],
  },
  selesnya: {
    id: "selesnya",
    name: "Selesnya",
    colors: "GW",
    motto: "All are welcome. All will be welcomed.",
    task: "a Calling",
    scroll: "pressed leaf",
    done: "The Song Is Sung",
    failed: "The Song Fades",
    change: "Listen Again",
    hold: "Let It Grow",
    bank: "The Grove",
    opener: "Carried on the breeze:",
    ranks: [
      "Seedling",
      "Acolyte",
      "Evangelist",
      "Wayfinder",
      "Voice of the Grove",
      "The Worldsoul",
    ],
    fits: ["tokens", "life", "counters", "creatures"],
    rivals: ["dimir", "rakdos", "golgari"],
  },
  orzhov: {
    id: "orzhov",
    name: "Orzhov",
    colors: "WB",
    motto: "Everyone pays. Eventually, everyone pays twice.",
    task: "a Debt",
    scroll: "contract",
    done: "Paid in Full",
    failed: "Written Off",
    change: "Renegotiate",
    hold: "Let the Interest Build",
    bank: "The Coffers",
    opener: "From the small print:",
    ranks: ["Debtor", "Collector", "Notary", "Pontiff", "Patriarch", "The Ghost Council"],
    fits: ["drain", "life", "sac", "treasure"],
    rivals: ["gruul", "rakdos", "boros"],
  },
  izzet: {
    id: "izzet",
    name: "Izzet",
    colors: "UR",
    motto: "The last explosion was only a rough draft.",
    task: "an Experiment",
    scroll: "blueprint",
    done: "Eureka!",
    failed: "It Exploded",
    change: "Swap the Reagents",
    hold: "Let It Simmer",
    bank: "The Laboratory",
    opener: "Found in the margin of a blueprint:",
    ranks: [
      "Test Subject",
      "Tinkerer",
      "Chemister",
      "Overcharger",
      "Storm Lead",
      "Firemind's Equal",
    ],
    fits: ["spells", "draw", "burn", "artifacts"],
    rivals: ["azorius", "simic", "gruul"],
  },
  golgari: {
    id: "golgari",
    name: "Golgari",
    colors: "BG",
    motto: "Nothing is wasted. Not even you.",
    task: "a Harvest",
    scroll: "strip of bark",
    done: "Reaped",
    failed: "Left to Rot",
    change: "Turn the Soil",
    hold: "Let It Ripen",
    bank: "The Compost",
    opener: "Whispered through the drains:",
    ranks: ["Spore", "Forager", "Rot Farmer", "Bone Tender", "Undercity Lich", "Heart of the Rot"],
    fits: ["grave", "sac", "mill", "removal"],
    rivals: ["boros", "selesnya", "simic"],
  },
  boros: {
    id: "boros",
    name: "Boros",
    colors: "RW",
    motto: "Justice, delivered at speed.",
    task: "an Order",
    scroll: "sealed dispatch",
    done: "Victory!",
    failed: "Fall Back",
    change: "Request New Orders",
    hold: "Hold the Line",
    bank: "The Armoury",
    opener: "Overheard in the barracks:",
    ranks: [
      "Recruit",
      "Shieldbearer",
      "Sergeant",
      "Flight Captain",
      "Warleader",
      "Angel's Right Hand",
    ],
    fits: ["gear", "creatures", "burn", "tokens"],
    rivals: ["dimir", "rakdos", "golgari"],
  },
  simic: {
    id: "simic",
    name: "Simic",
    colors: "GU",
    motto: "Nature got us this far. We'll take it from here.",
    task: "a Hypothesis",
    scroll: "specimen label",
    done: "Proven",
    failed: "Back to the Tank",
    change: "Alter the Variables",
    hold: "Observe Further",
    bank: "The Specimen Tanks",
    opener: "From a damp lab notebook:",
    ranks: ["Sample", "Lab Hand", "Splicer", "Biomancer", "Lead Researcher", "Apex Specimen"],
    fits: ["counters", "ramp", "draw", "bounce"],
    rivals: ["izzet", "golgari", "gruul"],
  },
  gateless: {
    id: "gateless",
    name: "Gateless",
    colors: "",
    motto: "Ten guilds. Zero of our business.",
    task: "a Job",
    scroll: "folded note",
    done: "Job Done",
    failed: "Job's Off",
    change: "Find Another Job",
    hold: "Lie Low",
    bank: "The Stash",
    opener: "Word on the street:",
    ranks: ["Stray", "Fixer", "Smuggler", "Ringer", "Folk Hero", "The One Who Broke the Guilds"],
    fits: ["artifacts"],
    rivals: ["azorius", "orzhov", "boros", "dimir"],
  },
};
