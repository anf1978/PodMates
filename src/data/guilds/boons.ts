// War of the Guilds: the Boons a completed task pays, for levels 1–4 (level 5 wins the game). Written like card
// text and sized by what the same effect would cost as a card: about 1–2 mana at level 1, 2–3 at level 2, 4–5
// at level 3 and 6 or more at level 4. Some reuse Mana Maelstrom's wording.
//
// `when`: "now" is used on the spot, "next" at the start of the player's next turn, and "hold" is kept secret
// and used whenever the player likes; a player can bank only one of those.
//
// Ids come from the position in each list: add to the end and reword in place; never reorder or delete.
import type { GuildId } from "./guilds";

export type BoonTiming = "now" | "next" | "hold";
export type BoonLevel = 1 | 2 | 3 | 4;

export interface GuildBoon {
  id: string;
  level: BoonLevel;
  guild: GuildId | null;
  when: BoonTiming;
  name: string;
  text: string;
}

type Row = readonly [when: BoonTiming, name: string, text: string];

const boons = (guild: GuildId | null, level: BoonLevel, list: readonly Row[]): GuildBoon[] =>
  list.map(([when, name, text], i) => ({
    id: `boon-${guild ?? "shared"}-${level}-${String(i + 1).padStart(2, "0")}`,
    level,
    guild,
    when,
    name,
    text,
  }));

const SHARED: Readonly<Record<BoonLevel, readonly Row[]>> = {
  1: [
    ["now", "Stray Coin", "Create a Treasure token."],
    ["now", "Quick Study", "Scry 2, then draw a card."],
    ["now", "Steady Footing", "Untap up to two lands you control."],
    ["now", "Street Food", "You gain 3 life. Create a Food token."],
    ["now", "Eager Recruit", "Create a 2/2 white Knight creature token with vigilance."],
    ["next", "Supply Cart", "Create a Treasure token, then scry 1."],
    [
      "next",
      "Morning Muster",
      "Put a +1/+1 counter on each of up to two target creatures you control.",
    ],
    ["next", "Early Bird", "Draw a card."],
    ["next", "Open Road", "You may play an additional land this turn."],
    ["next", "Fresh Whetstones", "Creatures you control get +1/+0 until end of turn."],
    ["hold", "Quick Escape", "Target creature you control gains hexproof until end of turn."],
    ["hold", "Small Print", "Counter target spell unless its controller pays {2}."],
    ["hold", "Loose Cobblestone", "This Boon deals 2 damage to any target."],
    ["hold", "Favour Owed", "The next spell you cast this turn costs {2} less to cast."],
    ["hold", "Back Door", "Target creature can't be blocked this turn."],
    ["hold", "Second Wind", "Untap target creature. It gets +1/+1 until end of turn."],
  ],
  2: [
    ["now", "Market Day", "Create two Treasure tokens."],
    ["now", "Borrowed Notes", "Draw two cards."],
    ["now", "Clean Sweep", "Destroy target artifact or enchantment."],
    ["now", "Hired Muscle", "Create a 3/3 green Beast creature token."],
    ["now", "Lost and Found", "Return target creature card from your graveyard to your hand."],
    [
      "next",
      "New Ground",
      "Search your library for a basic land card, put it onto the battlefield, then shuffle.",
    ],
    [
      "next",
      "Early Edition",
      "Look at the top four cards of your library. Put two into your hand and the rest on the bottom.",
    ],
    [
      "next",
      "Marching Band",
      "Create three 1/1 white Soldier creature tokens. They gain haste until end of turn.",
    ],
    ["next", "Discount Day", "Spells you cast this turn cost {1} less to cast."],
    [
      "next",
      "Head Start",
      "Target creature you control gets +3/+3 and gains trample until end of turn.",
    ],
    [
      "hold",
      "Bodyguard",
      "Target permanent you control gains hexproof and indestructible until end of turn.",
    ],
    ["hold", "Objection", "Counter target spell unless its controller pays {3}."],
    ["hold", "Sudden Weather", "This Boon deals 3 damage to any target."],
    ["hold", "Wrong Address", "Return target nonland permanent to its owner's hand."],
    ["hold", "Open Invitation", "You may cast a creature spell this turn as though it had flash."],
    [
      "hold",
      "Quick Change",
      "Choose new targets for target spell or ability that targets only one thing.",
    ],
  ],
  3: [
    ["now", "Trade Fleet", "Create three Treasure tokens."],
    ["now", "Open Library", "Draw three cards, then discard a card."],
    ["now", "Eviction", "Destroy target nonland permanent."],
    [
      "now",
      "Show of Strength",
      "Put three +1/+1 counters on target creature you control. It fights up to one target creature.",
    ],
    [
      "now",
      "Old Friend",
      "Return target creature card from your graveyard to the battlefield tapped.",
    ],
    [
      "next",
      "Two Roads",
      "Search your library for up to two basic land cards, put them onto the battlefield, then shuffle.",
    ],
    [
      "next",
      "The Right Book",
      "Search your library for a card, put it into your hand, then shuffle.",
    ],
    [
      "next",
      "Whole Neighbourhood",
      "Create four 2/2 white Knight creature tokens. They can't attack this turn.",
    ],
    [
      "next",
      "Early Harvest",
      "Untap all lands you control at the beginning of your second main phase.",
    ],
    [
      "next",
      "Battle Hymn",
      "Creatures you control get +2/+2 and gain vigilance until end of turn.",
    ],
    ["hold", "No", "Counter target spell."],
    [
      "hold",
      "Safe House",
      "Permanents you control gain hexproof and indestructible until end of turn.",
    ],
    [
      "hold",
      "Falling Masonry",
      "This Boon deals 5 damage divided as you choose among any number of targets.",
    ],
    [
      "hold",
      "Echo in the Square",
      "Copy target instant or sorcery spell. You may choose new targets for the copy.",
    ],
    ["hold", "Relocation", "Return up to two target nonland permanents to their owners' hands."],
    [
      "hold",
      "Ambush",
      "You may put a creature card from your hand onto the battlefield. It gains haste.",
    ],
  ],
  4: [
    ["now", "Dragon's Hoard", "Create five Treasure tokens."],
    ["now", "Grand Archive", "Draw five cards."],
    [
      "now",
      "Block Party",
      "Create six 1/1 white Soldier creature tokens and put a +1/+1 counter on each creature you control.",
    ],
    [
      "now",
      "Urban Renewal",
      "Destroy up to three target nonland permanents, each controlled by a different player.",
    ],
    [
      "now",
      "Everyone Comes Back",
      "Return up to two target creature cards from your graveyard to the battlefield.",
    ],
    [
      "next",
      "Second Assault",
      "After your first combat phase this turn, untap all creatures you control. There is an additional combat phase.",
    ],
    [
      "next",
      "Free Sample",
      "You may cast one spell from your hand this turn without paying its mana cost.",
    ],
    ["next", "Flood of Plenty", "Double the amount of mana your lands produce this turn."],
    [
      "next",
      "Overrun the Streets",
      "Creatures you control get +3/+3 and gain trample until end of turn.",
    ],
    [
      "next",
      "The Exact Page",
      "Search your library for two cards, put them into your hand, then shuffle.",
    ],
    ["hold", "Absolutely Not", "Counter target spell or ability. Its controller loses 5 life."],
    [
      "hold",
      "Untouchable",
      "Until your next turn, you and permanents you control gain hexproof, and your creatures gain indestructible.",
    ],
    ["hold", "Demolition", "Destroy all artifacts and enchantments your opponents control."],
    ["hold", "Change of Heart", "Gain control of target creature. Untap it. It gains haste."],
    [
      "hold",
      "Perfect Copies",
      "Create two tokens that are copies of target nonland permanent, except they aren't legendary.",
    ],
    [
      "hold",
      "Tidal Return",
      "Return each creature an opponent of your choice controls to its owner's hand.",
    ],
  ],
};

const GUILD_1: Readonly<Record<GuildId, readonly Row[]>> = {
  azorius: [
    ["now", "Proper Procedure", "Scry 3, then draw a card."],
    ["next", "Morning Patrol", "Create a 1/1 white Bird creature token with flying."],
    [
      "hold",
      "Stay of Movement",
      "Tap target creature. It doesn't untap during its controller's next untap step.",
    ],
    ["hold", "Point of Order", "Counter target activated or triggered ability."],
  ],
  dimir: [
    ["now", "Read Their Mail", "Look at target opponent's hand, then draw a card."],
    ["next", "Alibi", "Target creature you control can't be blocked this turn."],
    [
      "hold",
      "Misplaced Thought",
      "Target opponent reveals their hand. You choose a nonland card from it. They discard that card.",
    ],
    ["hold", "Never Here", "Return target creature you control to its owner's hand. Draw a card."],
  ],
  rakdos: [
    ["now", "Audience Participation", "This Boon deals 2 damage to each opponent."],
    ["next", "Warm-Up Act", "Create a 2/1 red Devil creature token with haste."],
    ["hold", "Trapdoor", "You may sacrifice a creature. If you do, draw two cards."],
    ["hold", "Knife from the Wings", "Target creature gets -2/-2 until end of turn."],
  ],
  gruul: [
    ["now", "Big Lunch", "Put two +1/+1 counters on target creature you control."],
    ["next", "Angry Morning", "Creatures you control gain trample and haste until end of turn."],
    ["hold", "Headbutt", "Target creature you control fights target creature you don't control."],
    ["hold", "Kick It Down", "Destroy target artifact."],
  ],
  selesnya: [
    ["now", "New Voice", "Create a 1/1 green and white Elf Knight creature token, then populate."],
    ["next", "Morning Chorus", "You gain 1 life for each creature you control. Scry 1."],
    ["hold", "Linked Arms", "Creatures you control get +1/+1 until end of turn."],
    [
      "hold",
      "Sheltering Bough",
      "Target creature you control gains indestructible until end of turn.",
    ],
  ],
  orzhov: [
    [
      "now",
      "Collection Plate",
      "Each opponent loses 1 life. You gain life equal to the life lost this way.",
    ],
    ["next", "Interest Payment", "Create a Treasure token. Each opponent loses 1 life."],
    [
      "hold",
      "Clause Nineteen",
      "Whenever a creature dies this turn, create a 1/1 white and black Spirit creature token with flying.",
    ],
    ["hold", "Penalty Fee", "Target player sacrifices a creature unless they pay 3 life."],
  ],
  izzet: [
    ["now", "Loose Spark", "Draw a card. This Boon deals 1 damage to any target."],
    ["next", "Fresh Boiler", "Add {U}{R}. Spend this mana only to cast noncreature spells."],
    [
      "hold",
      "Unstable Reagent",
      "Copy the next instant or sorcery spell with mana value 3 or less you cast this turn.",
    ],
    ["hold", "Short Circuit", "Counter target noncreature spell unless its controller pays {2}."],
  ],
  golgari: [
    [
      "now",
      "Turned Earth",
      "Mill three cards, then return a creature or land card from your graveyard to your hand.",
    ],
    ["next", "First Sprouts", "Create two 1/1 green Saproling creature tokens."],
    ["hold", "Creeping Mould", "Target creature gets -2/-2 until end of turn. You gain 2 life."],
    ["hold", "Return to Soil", "Exile up to three target cards from graveyards. Draw a card."],
  ],
  boros: [
    [
      "now",
      "Field Promotion",
      "Put a +1/+1 counter on each attacking or tapped creature you control.",
    ],
    [
      "next",
      "Dawn Charge",
      "Creatures you control get +1/+0 and gain first strike until end of turn.",
    ],
    ["hold", "Signal Flare", "This Boon deals 2 damage to any target and you gain 2 life."],
    ["hold", "Shield Wall Breaker", "Target creature can't block this turn."],
  ],
  simic: [
    [
      "now",
      "Growth Serum",
      "Put a +1/+1 counter on target creature you control, then proliferate.",
    ],
    [
      "next",
      "Fresh Culture",
      "Look at the top three cards of your library. You may put a land card from among them onto the battlefield.",
    ],
    [
      "hold",
      "Rapid Adaptation",
      "Target creature gets +2/+2 and gains hexproof until end of turn.",
    ],
    ["hold", "Back in the Tank", "Return target creature to its owner's hand."],
  ],
  gateless: [
    ["now", "Fell off a Cart", "Create a Treasure token and a Clue token."],
    ["next", "Useful Junk", "Create a 1/1 colorless Thopter artifact creature token with flying."],
    [
      "hold",
      "False Papers",
      "Target permanent gains protection from the color of your choice until end of turn.",
    ],
    ["hold", "Crowbar", "Destroy target artifact with mana value 3 or less."],
  ],
};

const RAKDOS_LATER: Readonly<Record<2 | 3 | 4, readonly Row[]>> = {
  2: [
    ["now", "Pyrotechnics", "This Boon deals 3 damage to each opponent."],
    ["next", "Understudies", "Create two 1/1 black and red Goblin creature tokens with haste."],
    ["hold", "Knife Trick", "Destroy target creature with mana value 3 or less."],
    ["hold", "Not in the Script", "Target opponent sacrifices a creature."],
  ],
  3: [
    [
      "now",
      "Encore",
      "Return target creature card from your graveyard to the battlefield. It gains haste. Sacrifice it when this turn ends.",
    ],
    [
      "next",
      "Ringmaster's Whip",
      "Creatures you control get +2/+0 and gain haste and menace until end of turn.",
    ],
    [
      "hold",
      "Volunteer from the Audience",
      "Gain control of target creature until end of turn. Untap it. It gains haste. You may sacrifice it.",
    ],
    [
      "hold",
      "Final Curtain",
      "Destroy target creature or planeswalker. Its controller loses 3 life.",
    ],
  ],
  4: [
    [
      "now",
      "Burn Down the House",
      "This Boon deals 6 damage divided as you choose among any number of targets, and 3 damage to each opponent.",
    ],
    [
      "next",
      "Command Performance",
      "Create a 6/6 black and red Demon creature token with flying, trample and haste.",
    ],
    ["hold", "Everyone Dies in the Third Act", "Each opponent sacrifices two creatures."],
    [
      "hold",
      "Standing Ovation",
      "Double the power of each creature you control until end of turn.",
    ],
  ],
};

const ALL_SHARED = ([1, 2, 3, 4] as const).flatMap((level) => boons(null, level, SHARED[level]));

export const GUILD_BOONS: readonly GuildBoon[] = [
  ...ALL_SHARED,
  ...Object.entries(GUILD_1).flatMap(([guild, list]) => boons(guild as GuildId, 1, list)),
  ...([2, 3, 4] as const).flatMap((level) => boons("rakdos", level, RAKDOS_LATER[level])),
];

const byId = new Map(GUILD_BOONS.map((boon) => [boon.id, boon]));
export const guildBoonById = (id: string): GuildBoon | undefined => byId.get(id);
