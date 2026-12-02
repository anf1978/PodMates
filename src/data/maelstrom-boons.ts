// Mana Maelstrom's Boon catalogue: 50 Boons per tier, written as Oracle-style rules text.
// `{dN}` marks a die the player rolls at the table (real dice): each distinct die is rolled once
// and its result used wherever it appears, so `-{d3}/-{d3}` is one roll. "The pace-setter" is
// named on the Boon card when it is drawn. Mythic Boons are rarer (a third of the weight) and can't be countered.
// Design thesis and sizing: docs/proposals/mana-maelstrom.md.

export type BoonTier = "lesser" | "generous" | "extravagant";
export type BoonFamily =
  | "mana"
  | "draw"
  | "tutor"
  | "recursion"
  | "tokens"
  | "counters"
  | "removal"
  | "counter"
  | "protection"
  | "life"
  | "combat"
  | "disruption"
  | "copy"
  | "extra"
  | "wild";

export interface Boon {
  id: string;
  tier: BoonTier;
  name: string;
  family: BoonFamily;
  text: string;
  /** Rarer, and the ability can't be countered. */
  mythic?: boolean;
  /** Boons that draw more Boons; Maelstrom resolves the extra draws. */
  special?: "bazaar" | "eye";
}

type Row = [id: string, name: string, family: BoonFamily, text: string, mythic?: boolean];
const rows = (tier: BoonTier, list: Row[]): Boon[] =>
  list.map(([id, name, family, text, mythic]) => ({
    id,
    tier,
    name,
    family,
    text,
    ...(mythic ? { mythic: true } : {}),
  }));

const LESSER = rows("lesser", [
  [
    "L1",
    "Stray Mote",
    "mana",
    "Add {d3} mana of any one color. It doesn't empty from your mana pool until end of turn.",
  ],
  [
    "L2",
    "Wild Sprout",
    "mana",
    "Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.",
  ],
  ["L3", "Spark Ember", "mana", "Create a Treasure token."],
  [
    "L4",
    "Lodestone Discount",
    "mana",
    "The next spell you cast this turn costs {d3} less to cast (generic mana only).",
  ],
  ["L5", "Untapped Root", "mana", "Untap up to two lands you control."],
  ["L6", "Fertile Shard", "mana", "You may put a land card from your hand onto the battlefield."],
  ["L7", "Glimmer of Insight", "draw", "Scry {d4}, then draw a card."],
  ["L8", "Whispered Page", "draw", "Draw a card. Roll {d6}. On a 6, draw another card."],
  ["L9", "Tidecaller's Sift", "draw", "Surveil {d4}."],
  ["L10", "Rummage", "draw", "Discard up to two cards, then draw that many cards."],
  [
    "L11",
    "Peek the Pile",
    "draw",
    "Look at the top {d6} cards of your library. Put one into your hand and the rest on the bottom in a random order.",
  ],
  ["L12", "Prying Eye", "draw", "Look at the pace-setter's hand, then scry 2."],
  [
    "L13",
    "Echo of Memory",
    "draw",
    "Exile the top card of your library. You may play it until the end of your next turn.",
  ],
  [
    "L14",
    "Shallow Grave",
    "recursion",
    "Return a creature card with mana value {d4} or less from your graveyard to your hand.",
  ],
  [
    "L15",
    "Recollection",
    "recursion",
    "Return an instant or sorcery card with mana value {d4} or less from your graveyard to your hand.",
  ],
  [
    "L16",
    "Salvage",
    "recursion",
    "Return an artifact or enchantment card with mana value 3 or less from your graveyard to your hand.",
  ],
  [
    "L17",
    "Rekindle the Field",
    "recursion",
    "Return a land card from your graveyard to the battlefield tapped.",
  ],
  ["L18", "Squire Call", "tokens", "Create {d3} 1/1 white Soldier creature tokens."],
  ["L19", "Spirit Wisp", "tokens", "Create a 1/1 white Spirit creature token with flying."],
  ["L20", "Clue Trail", "tokens", "Create a Clue token."],
  ["L21", "Food Cache", "tokens", "Create {d3} Food tokens."],
  [
    "L22",
    "Wandering Thopter",
    "tokens",
    "Create a 1/1 colorless Thopter artifact creature token with flying.",
  ],
  [
    "L23",
    "Brief Vigor",
    "counters",
    "Put a +1/+1 counter on each of up to {d3} creatures you control.",
  ],
  ["L24", "Battle Hymn", "counters", "Creatures you control get +1/+0 until end of turn."],
  ["L25", "Proliferate Pulse", "counters", "Proliferate."],
  ["L26", "Pathfinder's Step", "counters", "A creature you control explores."],
  [
    "L27",
    "Heroic Surge",
    "counters",
    "A creature you control gets +{d6}/+0 and gains trample until end of turn.",
  ],
  [
    "L28",
    "Ember Jab",
    "removal",
    "Deal {d4} damage to a creature or planeswalker an opponent controls.",
  ],
  [
    "L29",
    "Rust Echo",
    "removal",
    "Destroy an artifact or enchantment with mana value {d4} or less.",
  ],
  [
    "L30",
    "Frost Snare",
    "removal",
    "Tap a creature. It doesn't untap during its controller's next untap step.",
  ],
  ["L31", "Weakening Hex", "removal", "A creature gets -{d3}/-{d3} until end of turn."],
  [
    "L32",
    "Tidal Nudge",
    "removal",
    "Return a nonland permanent with mana value 2 or less to its owner's hand.",
  ],
  [
    "L33",
    "Ward Glyph",
    "protection",
    "A permanent you control gains hexproof until your next turn.",
  ],
  [
    "L34",
    "Feather Shield",
    "protection",
    "Prevent the next {d6} damage that would be dealt to you before your next turn.",
  ],
  [
    "L35",
    "Stalwart Stance",
    "protection",
    "A creature you control gains indestructible until your next turn.",
  ],
  ["L36", "Graveward", "disruption", "Exile up to {d3} cards from graveyards."],
  ["L37", "Wellspring Sip", "life", "You gain {d6} life."],
  [
    "L38",
    "Leech Breath",
    "life",
    "Each opponent loses 1 life. You gain life equal to the life lost this way.",
  ],
  ["L39", "Drain Dart", "life", "The pace-setter loses {d4} life and you gain that much life."],
  [
    "L40",
    "Fleetfoot",
    "combat",
    "A creature you control gains haste and vigilance until end of turn.",
  ],
  [
    "L41",
    "Shadowstep",
    "combat",
    "A creature you control with power 3 or less can't be blocked this turn.",
  ],
  [
    "L42",
    "Vampire's Edge",
    "combat",
    "A creature you control gains first strike and lifelink until end of turn.",
  ],
  ["L43", "Goad Whisper", "combat", "Goad a creature an opponent controls."],
  [
    "L44",
    "Tithe of Delay",
    "disruption",
    "The first spell the pace-setter casts during their next turn costs {d3} more to cast.",
  ],
  ["L45", "Muddled Thoughts", "disruption", "The pace-setter discards a card of their choice."],
  ["L46", "Mill Gust", "disruption", "A player of your choice mills {d6} cards."],
  [
    "L47",
    "Fortune's Spinner",
    "wild",
    "Roll {d6}. 1–2: create a Treasure token. 3–4: draw a card. 5–6: create a 2/2 green Bear creature token.",
  ],
  [
    "L48",
    "Mirror Glint",
    "copy",
    "When you next cast an instant or sorcery spell with mana value 2 or less this turn, copy it. You may choose new targets for the copy.",
  ],
  ["L49", "Delver's Call", "wild", "Venture into the dungeon."],
  [
    "L50",
    "Planar Flicker",
    "wild",
    "Exile a creature you control, then return it to the battlefield under its owner's control.",
  ],
]);

const GENEROUS = rows("generous", [
  [
    "G1",
    "Verdant Path",
    "mana",
    "Search your library for up to two basic land cards. Put one onto the battlefield tapped and the other into your hand, then shuffle.",
  ],
  ["G2", "Gilded Cache", "mana", "Create {d4} Treasure tokens."],
  [
    "G3",
    "Leyline Tap",
    "mana",
    "Until end of turn, whenever you tap a land for mana, add one additional mana of any type that land produced.",
  ],
  [
    "G4",
    "Maelstrom Shard",
    "mana",
    'Create a colorless artifact token named Maelstrom Shard with "{T}: Add one mana of any color in your commander\'s color identity."',
  ],
  [
    "G5",
    "Bountiful Rite",
    "mana",
    "The next {d3} spells you cast this turn each cost 1 less to cast.",
  ],
  [
    "G6",
    "Twinned Spell",
    "copy",
    "When you next cast an instant or sorcery spell this turn, copy it. You may choose new targets for the copy.",
  ],
  ["G7", "Torrent of Thought", "draw", "Draw {d4} cards, then draw one more card."],
  [
    "G8",
    "Seer's Bargain",
    "draw",
    "Look at the top five cards of your library. Put two into your hand and the rest on the bottom in any order.",
  ],
  [
    "G9",
    "Phantasmal Library",
    "draw",
    "Exile the top {d4} cards of your library. Until the end of your next turn, you may play those cards.",
  ],
  [
    "G10",
    "Echoing Insight",
    "draw",
    "Whenever you cast one of your next {d3} spells this turn, draw a card.",
  ],
  ["G11", "Fresh Fortune", "draw", "Discard your hand, then draw that many cards plus one."],
  [
    "G12",
    "Toll of Knowledge",
    "draw",
    "Until your next turn, whenever an opponent casts a spell, you draw a card unless that player pays 1.",
  ],
  [
    "G13",
    "Guided Hand",
    "tutor",
    "Search your library for a creature card, reveal it, put it into your hand, then shuffle.",
  ],
  [
    "G14",
    "Artificer's Request",
    "tutor",
    "Search your library for an artifact or enchantment card, reveal it, put it into your hand, then shuffle.",
  ],
  [
    "G15",
    "Scholar's Request",
    "tutor",
    "Search your library for an instant or sorcery card, reveal it, put it into your hand, then shuffle.",
  ],
  [
    "G16",
    "Cartographer",
    "tutor",
    "Search your library for a land card, put it onto the battlefield untapped, then shuffle.",
  ],
  [
    "G17",
    "Second Dawn",
    "recursion",
    "Return a creature card with mana value {d6} or less from your graveyard to the battlefield.",
  ],
  [
    "G18",
    "Eternal Archive",
    "recursion",
    "Return up to {d3} permanent cards from your graveyard to your hand.",
  ],
  [
    "G19",
    "Flashback Surge",
    "recursion",
    "An instant or sorcery card in your graveyard gains flashback until end of turn. Its flashback cost is equal to its mana cost.",
  ],
  ["G20", "Cascading Current", "wild", "The next spell you cast this turn has cascade."],
  ["G21", "Wolf Pack", "tokens", "Create {d4} 2/2 green Wolf creature tokens."],
  ["G22", "Drake Brood", "tokens", "Create two 2/2 blue Drake creature tokens with flying."],
  [
    "G23",
    "Mirror Image",
    "copy",
    "Create a token that's a copy of a creature you control, except it isn't legendary.",
  ],
  [
    "G24",
    "Golem Forge",
    "tokens",
    "Create a colorless Golem artifact creature token whose power and toughness are each {d6} plus 1.",
  ],
  [
    "G25",
    "Spectral Host",
    "tokens",
    "Create {d3} 1/1 white Spirit creature tokens with flying. They gain haste until end of turn.",
  ],
  ["G26", "Storm Anthem", "counters", "Creatures you control get +1/+1 until your next turn."],
  [
    "G27",
    "Bloom of Strength",
    "counters",
    "Distribute {d4} +1/+1 counters among creatures you control.",
  ],
  ["G28", "Double Pulse", "counters", "Proliferate, then proliferate again."],
  ["G29", "Monarch's Mantle", "wild", "You become the monarch."],
  ["G30", "Undercity Claim", "wild", "You take the initiative."],
  [
    "G31",
    "Exile Light",
    "removal",
    "Exile a creature. Its controller gains life equal to its power.",
  ],
  ["G32", "Shatter Pulse", "removal", "Destroy an artifact or enchantment."],
  [
    "G33",
    "Unmaking",
    "removal",
    "Destroy a nonland permanent with mana value {d6} or less that an opponent controls.",
  ],
  ["G34", "Spin into Myth", "removal", "Put a nonland permanent on top of its owner's library."],
  [
    "G35",
    "Lightning Arc",
    "removal",
    "Deal {d8} damage divided as you choose among any number of creatures and/or planeswalkers.",
  ],
  [
    "G36",
    "Mana Leak Mirage",
    "counter",
    "The first time an opponent casts a spell before your next turn, counter that spell unless its controller pays {d4}.",
  ],
  [
    "G37",
    "Aegis of Storms",
    "protection",
    "Creatures you control gain hexproof until your next turn.",
  ],
  [
    "G38",
    "Haven Fog",
    "protection",
    "Prevent all combat damage that would be dealt to you and planeswalkers you control until your next turn.",
  ],
  [
    "G39",
    "Ghostly Bulwark",
    "protection",
    "Creatures you control gain indestructible until your next turn.",
  ],
  [
    "G40",
    "Veiled Commander",
    "protection",
    "You and your commander gain hexproof until your next turn.",
  ],
  ["G41", "Healing Torrent", "life", "Roll {d10}. You gain twice the result in life."],
  [
    "G42",
    "Life Siphon",
    "life",
    "Each opponent loses {d4} life. You gain life equal to the total life lost this way.",
  ],
  [
    "G43",
    "Battle Fury",
    "combat",
    "Creatures you control get +2/+0 and gain trample until end of turn.",
  ],
  ["G44", "Phantom Raid", "combat", "Up to {d3} creatures you control can't be blocked this turn."],
  ["G45", "Mass Goad", "combat", "Goad each creature the pace-setter controls."],
  [
    "G46",
    "Embargo",
    "disruption",
    "Until your next turn, spells the pace-setter casts cost 2 more to cast.",
  ],
  [
    "G47",
    "Mindscour",
    "disruption",
    "The pace-setter reveals their hand. You choose a nonland card from it. That player discards that card.",
  ],
  [
    "G48",
    "Stasis Lock",
    "disruption",
    "Up to {d3} permanents the pace-setter controls don't untap during their controller's next untap step.",
  ],
  [
    "G49",
    "Threaten the Storm",
    "wild",
    "Gain control of a creature an opponent controls until end of turn. Untap it. It gains haste until end of turn.",
  ],
  [
    "G50",
    "Storm Spinner",
    "wild",
    "Roll {d6}. 1: create three Treasure tokens. 2: draw three cards. 3: create three 2/2 green Wolf creature tokens. 4: destroy a nonland permanent with mana value 4 or less. 5: you gain 10 life. 6: choose one of the above.",
  ],
]);

const EXTRAVAGANT = rows("extravagant", [
  [
    "X1",
    "Mana Geyser",
    "mana",
    "Add {d10} mana in any combination of colors. It doesn't empty from your mana pool until end of turn.",
  ],
  [
    "X2",
    "Primal Bloom",
    "mana",
    "Search your library for up to three land cards, put them onto the battlefield untapped, then shuffle.",
  ],
  [
    "X3",
    "Maelstrom Engine",
    "mana",
    'Create a colorless artifact token named Maelstrom Engine with "{T}: Add two mana of any one color in your commander\'s color identity."',
  ],
  [
    "X4",
    "Free Rein",
    "mana",
    "You may cast a spell with mana value {d8} or less from your hand without paying its mana cost.",
  ],
  [
    "X5",
    "Cost Collapse",
    "mana",
    "This turn, spells you cast cost {d4} less to cast (generic mana only).",
  ],
  [
    "X6",
    "Font of Revelation",
    "draw",
    "Draw {d8} cards, then draw one more card. You have no maximum hand size until your next turn.",
  ],
  ["X7", "Personal Wheel", "draw", "Discard your hand, then draw seven cards."],
  [
    "X8",
    "Oracle's Hoard",
    "draw",
    "Look at the top ten cards of your library. Put {d4} of them, plus one more, into your hand and the rest into your graveyard.",
  ],
  [
    "X9",
    "Arcane Reservoir",
    "draw",
    "Until your next turn, whenever you cast a spell, draw a card.",
  ],
  [
    "X10",
    "Perfect Answer",
    "tutor",
    "Search your library for up to two cards, put them into your hand, then shuffle.",
    true,
  ],
  [
    "X11",
    "Summoner's Calling",
    "tutor",
    "Search your library for a creature card with mana value {d10} or less, put it onto the battlefield, then shuffle.",
  ],
  [
    "X12",
    "Planar Requisition",
    "tutor",
    "Search your library for an artifact or enchantment card with mana value {d8} or less, put it onto the battlefield, then shuffle.",
  ],
  [
    "X13",
    "Mass Resurrection",
    "recursion",
    "Return all creature cards with mana value {d4} or less from your graveyard to the battlefield.",
  ],
  [
    "X14",
    "Return of the Fallen",
    "recursion",
    "Return up to {d3} permanent cards from your graveyard to the battlefield.",
  ],
  [
    "X15",
    "Living Archive",
    "recursion",
    "Until your next turn, you may play lands and cast spells from your graveyard. If a card cast this way would leave the stack, exile it instead.",
  ],
  [
    "X16",
    "Unleashed Commander",
    "recursion",
    "Put your commander onto the battlefield from the command zone. It gains haste. (Commander tax doesn't increase.)",
    true,
  ],
  ["X17", "Dragon's Brood", "tokens", "Create {d3} 4/4 red Dragon creature tokens with flying."],
  [
    "X18",
    "Legion Muster",
    "tokens",
    "Create {d12} 1/1 white Soldier creature tokens. They gain haste until end of turn.",
  ],
  [
    "X19",
    "Titan Forge",
    "tokens",
    "Create a green Avatar creature token with trample whose power and toughness are each {d6} plus 6.",
  ],
  [
    "X20",
    "Mirror Legion",
    "copy",
    "For each of up to {d4} nonland permanents you control, create a token that's a copy of it, except it isn't legendary.",
  ],
  [
    "X21",
    "Stolen Shadows",
    "copy",
    "Create a token that's a copy of a creature an opponent controls, except it isn't legendary. It gains haste.",
  ],
  [
    "X22",
    "Crown of the Maelstrom",
    "counters",
    'You get an emblem with "Creatures you control get +1/+1."',
    true,
  ],
  [
    "X23",
    "Overflowing Vessel",
    "counters",
    "Until your next turn, if one or more counters would be put on a permanent you control, twice that many are put on it instead.",
  ],
  [
    "X24",
    "Ultimatum Spark",
    "counters",
    "Put {d4} +1/+1 counters on each creature you control and {d4} loyalty counters on each planeswalker you control.",
  ],
  [
    "X25",
    "Unravelling",
    "removal",
    "Destroy up to {d3} nonland permanents your opponents control.",
  ],
  [
    "X26",
    "Oblivion Roll",
    "removal",
    "Exile each nonland permanent your opponents control with mana value exactly {d6}.",
  ],
  [
    "X27",
    "Tribute to the Storm",
    "removal",
    "The pace-setter sacrifices a creature, an artifact, an enchantment and a planeswalker.",
  ],
  [
    "X28",
    "Thunder Judgment",
    "removal",
    "Deal {d20} damage divided as you choose among any number of creatures, planeswalkers and opponents.",
  ],
  [
    "X29",
    "Steal Thunder",
    "removal",
    "Gain control of a nonland permanent with mana value {d8} or less that an opponent controls.",
    true,
  ],
  [
    "X30",
    "Ebb Tide",
    "removal",
    "Return each nonland permanent the pace-setter controls with mana value {d4} or less to its owner's hand.",
  ],
  [
    "X31",
    "Storm's Sanctuary",
    "protection",
    "Permanents you control gain hexproof and indestructible until your next turn.",
  ],
  [
    "X32",
    "Platinum Shell",
    "protection",
    "Until your next turn, you can't lose the game and your opponents can't win the game.",
    true,
  ],
  [
    "X33",
    "Spell Ward",
    "counter",
    "Until your next turn, the first two spells an opponent casts that target you or a permanent you control are countered.",
  ],
  [
    "X34",
    "Font of Life",
    "life",
    "If your life total is less than your starting life total, it becomes your starting life total. Otherwise, you gain {d20} life.",
  ],
  [
    "X35",
    "Soul Siphon",
    "life",
    "Each opponent loses {d10} life. You gain life equal to the total life lost this way.",
  ],
  [
    "X36",
    "Second Onslaught",
    "extra",
    "After the first combat phase this turn, there is an additional combat phase followed by an additional main phase. Untap all creatures you control at the start of that combat.",
  ],
  [
    "X37",
    "Unstoppable Host",
    "combat",
    "Creatures you control get +{d4}/+0 and gain trample and haste until end of turn.",
  ],
  [
    "X38",
    "Grand Goad",
    "combat",
    "Goad each creature your opponents control. Until your next turn, creatures can't attack you.",
  ],
  ["X39", "Time Freeze", "disruption", "The pace-setter skips their next untap step.", true],
  [
    "X40",
    "Silence of the Storm",
    "disruption",
    "Your opponents can't cast spells during your turn. Until your next turn, spells the pace-setter casts cost {d3} more to cast.",
  ],
  [
    "X41",
    "Mind Shatter",
    "disruption",
    "Each opponent reveals their hand. For each of them, you choose a nonland card from it, and that player discards that card.",
  ],
  [
    "X42",
    "Siphoned Library",
    "disruption",
    "Exile the top {d6} cards of the pace-setter's library. Until your next end step, you may cast spells from among them, and you may spend mana as though it were mana of any color to cast them.",
  ],
  [
    "X43",
    "Borrowed Time",
    "extra",
    "Take an extra turn after this one. You don't get a Boon during it.",
    true,
  ],
  [
    "X44",
    "Echo Chamber",
    "copy",
    "Whenever you cast an instant or sorcery spell this turn, copy it. You may choose new targets for the copies.",
    true,
  ],
  [
    "X45",
    "Rewind the Clock",
    "extra",
    "At the beginning of your postcombat main phase this turn, untap all lands you control.",
  ],
  [
    "X46",
    "Ascendant Shift",
    "wild",
    "Sacrifice a creature you control. Reveal cards from the top of your library until you reveal a creature card with greater mana value. Put it onto the battlefield and shuffle the rest into your library.",
  ],
  ["X47", "Reality Swap", "wild", "You may exchange life totals with the pace-setter."],
  [
    "X48",
    "Pandemonium",
    "wild",
    "Roll {d6}. 1: each opponent sacrifices a creature. 2: each opponent mills ten cards. 3: draw three cards. 4: create a 6/6 green Wurm creature token. 5: you gain 15 life. 6: choose one of the above.",
  ],
  [
    "X49",
    "Grand Bazaar",
    "wild",
    "You get two Generous Boons as well. (Maelstrom draws them below.)",
    true,
  ],
  [
    "X50",
    "Eye of the Storm",
    "wild",
    "Roll {d100} and enter the result. 01–60: you get two Generous Boons. 61–95: two more Extravagant Boons are drawn; choose one. 96–00: you get two more Extravagant Boons.",
    true,
  ],
]);

const special: Record<string, Boon["special"]> = { X49: "bazaar", X50: "eye" };

export const BOONS: readonly Boon[] = [...LESSER, ...GENEROUS, ...EXTRAVAGANT].map((boon) =>
  special[boon.id] ? { ...boon, special: special[boon.id] } : boon,
);

export const boonById = (id: string): Boon | undefined => BOONS.find((boon) => boon.id === id);
