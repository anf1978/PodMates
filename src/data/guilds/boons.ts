// War of the Guilds: the Boons a completed task pays, for levels 1–4 (level 5 wins the game). Written like card
// text and sized by what the same effect would cost as a card: about 1–2 mana at level 1, 2–3 at level 2, 4–5
// at level 3 and 6 or more at level 4. Some reuse Mana Maelstrom's wording.
//
// `when`: "now" is used on the spot, "next" at the start of the player's next turn, and "hold" is kept secret
// and used whenever the player likes; a player can bank only one of those.
//
// Ids come from the position in each list: add to the end and reword in place; never reorder or delete.
import { GUILD_IDS, type GuildId } from "./guilds";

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

/** Each guild's own Boons for levels 2–4, four a level. */
const GUILD_LATER: Readonly<Record<GuildId, Readonly<Record<2 | 3 | 4, readonly Row[]>>>> = {
  azorius: {
    2: [
      [
        "now",
        "Sworn Testimony",
        "Draw a card for each of up to two tapped creatures your opponents control.",
      ],
      ["next", "Sky Bailiffs", "Create two 1/1 white Bird creature tokens with flying."],
      [
        "hold",
        "Cease and Desist",
        "Tap up to two target creatures. They don't untap during their controllers' next untap steps.",
      ],
      [
        "hold",
        "Return to Sender",
        "Return target nonland permanent to its owner's hand. You gain 2 life.",
      ],
    ],
    3: [
      ["now", "Injunction", "Exile target nonland permanent. Its owner draws a card."],
      [
        "next",
        "Full Session",
        "Create a 4/4 white and blue Sphinx creature token with flying and vigilance.",
      ],
      ["hold", "Out of Order", "Counter target spell. Scry 2."],
      ["hold", "Curfew", "Tap all creatures target opponent controls."],
    ],
    4: [
      ["now", "Supreme Ruling", "Exile up to two target nonland permanents. Draw a card for each."],
      [
        "next",
        "Parliament in Flight",
        "Creatures you control gain flying, vigilance and lifelink until end of turn.",
      ],
      ["hold", "Case Dismissed", "Counter target spell and exile it. Draw two cards."],
      [
        "hold",
        "Lockdown",
        "Tap all creatures your opponents control. They don't untap during their controllers' next untap steps.",
      ],
    ],
  },
  dimir: {
    2: [
      [
        "now",
        "Open Secrets",
        "Each opponent mills four cards. Put a card milled this way on top of its owner's library, or draw a card.",
      ],
      [
        "next",
        "Sleeper Agent",
        "Create a 2/2 blue and black Spy creature token that can't be blocked.",
      ],
      ["hold", "Unmarked Envelope", "Target opponent discards two cards."],
      [
        "hold",
        "It Was Like That Already",
        "Return target creature to its owner's hand. That player mills three cards.",
      ],
    ],
    3: [
      [
        "now",
        "Memory Heist",
        "Look at target opponent's hand. You may cast a spell from it with mana value 4 or less without paying its cost.",
      ],
      [
        "next",
        "Night Shift",
        "Creatures you control can't be blocked this turn. Whenever one deals combat damage to a player, draw a card.",
      ],
      ["hold", "Deniable Accident", "Destroy target creature. Nobody saw anything. Scry 2."],
      ["hold", "Wiretap", "Counter target spell unless its controller pays {5}. Draw a card."],
    ],
    4: [
      [
        "now",
        "Total Recall",
        "Put target creature card from an opponent's graveyard onto the battlefield under your control. Draw two cards.",
      ],
      ["next", "Everyone Is Us", "Draw cards until you have seven cards in hand."],
      [
        "hold",
        "Identity Theft",
        "Gain control of target creature or artifact. Its owner draws a card.",
      ],
      [
        "hold",
        "Never Happened",
        "Counter target spell. Search its controller's library for any number of cards with that name and exile them.",
      ],
    ],
  },
  rakdos: {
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
  },
  gruul: {
    2: [
      ["now", "Second Lunch", "Put three +1/+1 counters on target creature you control."],
      ["next", "Loud Friends", "Create a 3/3 red and green Boar creature token with haste."],
      ["hold", "Not Yours Anymore", "Destroy target artifact, enchantment or nonbasic land."],
      [
        "hold",
        "Bigger Headbutt",
        "Target creature you control gets +2/+2 until end of turn, then fights target creature you don't control.",
      ],
    ],
    3: [
      ["now", "Flatten It", "Destroy up to two target artifacts, enchantments or nonbasic lands."],
      [
        "next",
        "Run Everywhere",
        "Creatures you control get +2/+2 and gain haste and trample until end of turn.",
      ],
      [
        "hold",
        "Eat the Evidence",
        "Target creature you control deals damage equal to its power to target creature or planeswalker.",
      ],
      [
        "hold",
        "Cannot Say No to Us",
        "Spells you control can't be countered this turn. Add {R}{R}{G}{G}.",
      ],
    ],
    4: [
      [
        "now",
        "Many Smash",
        "Each creature you control fights up to one target creature. They gain indestructible until end of turn.",
      ],
      [
        "next",
        "Old God, New Friend",
        "Create an 8/8 red and green Beast creature token with trample and haste.",
      ],
      [
        "hold",
        "Knock Down the District",
        "Destroy all artifacts and enchantments. Creatures you control get +1/+1 until end of turn for each.",
      ],
      [
        "hold",
        "Hit It Again",
        "Target creature you control gains double strike and trample until end of turn. Untap it.",
      ],
    ],
  },
  selesnya: {
    2: [
      [
        "now",
        "Shared Table",
        "Create two 1/1 green and white Citizen creature tokens. You gain 1 life for each creature you control.",
      ],
      [
        "next",
        "Growing Season",
        "Put a +1/+1 counter on each of up to three target creatures you control.",
      ],
      [
        "hold",
        "Many Hands",
        "Creatures you control get +1/+1 and gain vigilance until end of turn. Untap them.",
      ],
      [
        "hold",
        "No One Left Behind",
        "Prevent all damage that would be dealt to creatures you control this turn.",
      ],
    ],
    3: [
      [
        "now",
        "Echoing Song",
        "Populate three times. If you control no creature tokens, create a 3/3 green Centaur token first.",
      ],
      [
        "next",
        "Pilgrim Road",
        "Create a 1/1 green and white Pilgrim creature token for each land you control with a basic land type, up to five.",
      ],
      [
        "hold",
        "Welcome Home",
        "Exile target attacking creature. Its controller gains life equal to its power.",
      ],
      [
        "hold",
        "Deep Roots",
        "Put a +1/+1 counter on each creature you control. They gain indestructible until end of turn.",
      ],
    ],
    4: [
      [
        "now",
        "Grand Convocation",
        "Create a token that's a copy of each creature token you control.",
      ],
      [
        "next",
        "March of the Grove",
        "Create an 8/8 green and white Elemental creature token with vigilance. You gain 8 life.",
      ],
      [
        "hold",
        "United We Stand",
        "Creatures you control get +X/+X until end of turn, where X is half the number of creatures you control, rounded up.",
      ],
      [
        "hold",
        "Sanctuary",
        "You and permanents you control gain protection from everything until your next turn, or until you attack.",
      ],
    ],
  },
  orzhov: {
    2: [
      [
        "now",
        "Tithes Collected",
        "Each opponent loses 2 life. You gain life equal to the life lost this way.",
      ],
      [
        "next",
        "Inherited Debt",
        "Create two 1/1 white and black Spirit creature tokens with flying.",
      ],
      [
        "hold",
        "Foreclosure",
        "Destroy target creature with power 3 or less. Create a Treasure token.",
      ],
      ["hold", "Read Before Signing", "Counter target spell unless its controller pays 5 life."],
    ],
    3: [
      [
        "now",
        "Estate Sale",
        "Destroy target creature or enchantment. You gain life equal to its mana value.",
      ],
      [
        "next",
        "Compound Interest",
        "Create two Treasure tokens. Each opponent loses 2 life and you gain 2 life for each of them.",
      ],
      [
        "hold",
        "Eternal Employment",
        "Return target creature card that was put into a graveyard this turn to the battlefield under your control.",
      ],
      [
        "hold",
        "Hidden Fees",
        "Until end of turn, whenever an opponent casts a spell, they lose 3 life and you gain 3 life.",
      ],
    ],
    4: [
      [
        "now",
        "Final Notice",
        "Each opponent loses a quarter of their life, rounded up. You gain that much life.",
      ],
      [
        "next",
        "Board of Ghosts",
        "Create four 2/2 white and black Spirit creature tokens with flying and lifelink.",
      ],
      [
        "hold",
        "Total Liquidation",
        "Destroy all creatures with mana value 3 or less. Create a Treasure token for each one an opponent controlled.",
      ],
      [
        "hold",
        "Debt Forgiven, Forever",
        "Exile target player's best creature and graveyard. The table decides which creature is best.",
      ],
    ],
  },
  izzet: {
    2: [
      [
        "now",
        "Bright Idea",
        "Draw two cards, then discard a card. If it was an instant or sorcery card, this Boon deals 2 damage to any target.",
      ],
      [
        "next",
        "Overclocked",
        "The first instant or sorcery spell you cast this turn is copied. You may choose new targets for the copy.",
      ],
      [
        "hold",
        "Pressure Valve",
        "This Boon deals 3 damage to target creature and 1 damage to its controller.",
      ],
      ["hold", "Redirected Current", "Return target spell or creature to its owner's hand."],
    ],
    3: [
      [
        "now",
        "Chain Reaction",
        "This Boon deals 2 damage to each creature your opponents control. Scry 2.",
      ],
      [
        "next",
        "Prototype Dragon",
        "Create a 4/4 blue and red Dragon creature token with flying and haste. It explodes when this turn ends: sacrifice it.",
      ],
      ["hold", "Peer Review", "Counter target noncreature spell. Copy it."],
      ["hold", "Live Wire", "This Boon deals 5 damage to any target. Draw a card."],
    ],
    4: [
      [
        "now",
        "Big Red Button",
        "This Boon deals 4 damage to each creature and planeswalker your opponents control.",
      ],
      [
        "next",
        "Perpetual Motion",
        "Instant and sorcery spells you cast this turn cost {3} less to cast, and you draw a card whenever you cast one.",
      ],
      [
        "hold",
        "Theoretical Maximum",
        "Copy target instant or sorcery spell three times. You may choose new targets for the copies.",
      ],
      [
        "hold",
        "Localised Weather Event",
        "This Boon deals 10 damage divided as you choose among any number of targets.",
      ],
    ],
  },
  golgari: {
    2: [
      [
        "now",
        "Fertile Ground",
        "Mill four cards. You may put a land or creature card milled this way into your hand.",
      ],
      [
        "next",
        "Night Bloom",
        "Return target creature card with mana value 3 or less from your graveyard to the battlefield.",
      ],
      ["hold", "Rot Sets In", "Target creature gets -4/-4 until end of turn."],
      [
        "hold",
        "Fresh Mulch",
        "You may sacrifice a creature. If you do, you gain life equal to its toughness and draw two cards.",
      ],
    ],
    3: [
      [
        "now",
        "Shallow Graves",
        "Return up to two target creature cards from any graveyards to their owners' hands. Destroy target creature.",
      ],
      [
        "next",
        "Fungal Spread",
        "Create a 1/1 green Saproling creature token for each creature card in your graveyard, up to five.",
      ],
      [
        "hold",
        "Dinner Guest",
        "Destroy target creature. Put two +1/+1 counters on a creature you control.",
      ],
      [
        "hold",
        "Not Finished With You",
        "Return target creature card from your graveyard to the battlefield. It enters tapped.",
      ],
    ],
    4: [
      [
        "now",
        "The Garden Gives",
        "Return up to three target permanent cards with total mana value 10 or less from your graveyard to the battlefield.",
      ],
      [
        "next",
        "Patient Worms",
        "Create a 9/9 black and green Wurm creature token with trample and deathtouch.",
      ],
      ["hold", "Everything Rots", "Creatures your opponents control get -3/-3 until end of turn."],
      [
        "hold",
        "Second Harvest",
        "Until end of turn, whenever a creature you control dies, return it to the battlefield tapped.",
      ],
    ],
  },
  boros: {
    2: [
      [
        "now",
        "Battlefield Commission",
        "Attach any Equipment you control for free, then put a +1/+1 counter on up to two target creatures.",
      ],
      [
        "next",
        "Reinforcements",
        "Create two 1/1 red and white Soldier creature tokens with haste and first strike.",
      ],
      ["hold", "Return Fire", "This Boon deals 4 damage to target attacking or blocking creature."],
      [
        "hold",
        "Hold the Line",
        "Creatures you control gain first strike until end of turn. You gain 1 life for each of them.",
      ],
    ],
    3: [
      [
        "now",
        "Decorated Hero",
        "Put a +1/+1 counter on target creature. It gains double strike until your next turn.",
      ],
      [
        "next",
        "Double Time",
        "Creatures you control get +1/+1 and gain haste and double strike until end of turn.",
      ],
      [
        "hold",
        "Swift Justice",
        "Destroy target creature that dealt damage this turn, or this Boon deals 4 damage to any target.",
      ],
      ["hold", "Air Support", "Creatures you control gain flying until end of turn."],
    ],
    4: [
      [
        "now",
        "Triumphal March",
        "Create five 1/1 red and white Soldier creature tokens. Creatures you control gain haste and get +1/+0 until end of turn.",
      ],
      [
        "next",
        "Angel on Duty",
        "Create a 5/5 red and white Angel creature token with flying, haste and lifelink.",
      ],
      [
        "hold",
        "Charge Again",
        "Untap all attacking creatures. After this phase, there is an additional combat phase.",
      ],
      [
        "hold",
        "Martial Law",
        "This Boon deals 5 damage to each of up to three target creatures. You gain 5 life.",
      ],
    ],
  },
  simic: {
    2: [
      [
        "now",
        "Controlled Mutation",
        "Double the number of +1/+1 counters on target creature, or put two on it.",
      ],
      [
        "next",
        "Tidal Growth",
        "Draw a card. You may put a land card from your hand onto the battlefield.",
      ],
      [
        "hold",
        "Slippery Specimen",
        "Target creature you control gains hexproof and can't be blocked until end of turn.",
      ],
      [
        "hold",
        "Reclassified",
        "Until end of turn, target creature becomes a 1/1 blue Frog and loses all abilities.",
      ],
    ],
    3: [
      [
        "now",
        "Accelerated Evolution",
        "Put a +1/+1 counter on each creature you control, then proliferate.",
      ],
      ["next", "Rich Nutrients", "Untap up to four lands. Draw a card."],
      [
        "hold",
        "Failed Experiment",
        "Counter target creature spell. Put counters on a creature you control equal to that spell's mana value, up to five.",
      ],
      [
        "hold",
        "Cloning Vat",
        "Create a token that's a copy of target creature you control, except it isn't legendary.",
      ],
    ],
    4: [
      [
        "now",
        "Directed Breeding",
        "Put four +1/+1 counters on each of up to three target creatures you control.",
      ],
      [
        "next",
        "Primordial Broth",
        "Draw cards equal to the greatest power among creatures you control, up to six.",
      ],
      [
        "hold",
        "Full Containment",
        "Return all creatures your opponents control with power 3 or less to their owners' hands.",
      ],
      [
        "hold",
        "Next Generation",
        "Double the counters on each permanent you control. Those permanents gain hexproof until end of turn.",
      ],
    ],
  },
  gateless: {
    2: [
      ["now", "Unattended Baggage", "Create a Treasure token, a Clue token and a Food token."],
      [
        "next",
        "Borrowed Tools",
        "Create a 2/2 colorless Golem artifact creature token with haste.",
      ],
      [
        "hold",
        "Wrong Uniform",
        "Target creature loses all abilities until end of turn and can't attack or block.",
      ],
      ["hold", "Known a Guy", "Untap up to three target artifacts or lands."],
    ],
    3: [
      [
        "now",
        "Fence of the Market",
        "Exchange control of a permanent you control and target nonland permanent with mana value 4 or less.",
      ],
      [
        "next",
        "Salvage Run",
        "Return up to two target artifact or colorless cards from your graveyard to your hand. Add {C}{C}.",
      ],
      [
        "hold",
        "Pull the Lever",
        "Destroy target nonland permanent controlled by a player whose rank is higher than yours, or 5 damage to any target.",
      ],
      [
        "hold",
        "Exit Strategy",
        "Exile any number of permanents you control. Return them to the battlefield untapped at end of turn.",
      ],
    ],
    4: [
      ["now", "Tax-Free Day", "Create four Treasure tokens. Draw two cards."],
      [
        "next",
        "Siege of the Guildgates",
        "Create a 10/10 colorless Construct artifact creature token with trample. It can't be blocked by only one creature.",
      ],
      [
        "hold",
        "Nobody's Rules",
        "End the turn. Exile all spells and abilities. If it's your turn, untap your permanents first.",
      ],
      [
        "hold",
        "Bring Down the Banners",
        "Destroy target permanent of each of up to three players. Each must be a different color from the others, or colorless.",
      ],
    ],
  },
};

const ALL_SHARED = ([1, 2, 3, 4] as const).flatMap((level) => boons(null, level, SHARED[level]));

export const GUILD_BOONS: readonly GuildBoon[] = [
  ...ALL_SHARED,
  ...Object.entries(GUILD_1).flatMap(([guild, list]) => boons(guild as GuildId, 1, list)),
  ...([2, 3, 4] as const).flatMap((level) =>
    GUILD_IDS.flatMap((guild) => boons(guild, level, GUILD_LATER[guild][level])),
  ),
];

const byId = new Map(GUILD_BOONS.map((boon) => [boon.id, boon]));
export const guildBoonById = (id: string): GuildBoon | undefined => byId.get(id);
