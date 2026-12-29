// Why each of the 59 official Game Changers earns that status, grouped in Wizards' five official
// categories (Commander Brackets update of Dec 14, 2026). Curated by hand: the list itself (which cards are
// Game Changers) comes from Scryfall's own flag in the card database; this table only explains each card and
// says which ones are Permanent Fast Mana, a category the bracket rules limit (none in Bracket 3, at most three
// in Bracket 4). Keep it in step with the official list; game-changers.test.ts checks the counts.

export const GAME_CHANGER_CATEGORIES = [
  "Disruption",
  "Tutors",
  "Resource advantage",
  "Permanent fast mana",
  "Combo pieces",
] as const;

export type GameChangerCategory = (typeof GAME_CHANGER_CATEGORIES)[number];

export const GAME_CHANGER_REASONS: Readonly<
  Record<string, { cat: GameChangerCategory; why: string }>
> = {
  // ---- Disruption (17) ----
  "Drannith Magistrate": {
    cat: "Disruption",
    why: "Locks opponents out of casting from anywhere but their hand — shuts down flashback, foretell, and most reanimation plans at once.",
  },
  Farewell: {
    cat: "Disruption",
    why: "Exiles any combination of artifacts, creatures, enchantments, and graveyards in one sorcery.",
  },
  Humility: {
    cat: "Disruption",
    why: "Strips every creature's abilities and shrinks them to 1/1 — shuts down most creature strategies at once.",
  },
  "Teferi's Protection": {
    cat: "Disruption",
    why: "Makes you and your board totally untouchable for a turn — dodges wraths, combat, and even life loss.",
  },
  "Cyclonic Rift": {
    cat: "Disruption",
    why: "Overload wipes every nonland permanent your opponents control while leaving yours untouched.",
  },
  "Fierce Guardianship": {
    cat: "Disruption",
    why: "A free counterspell as long as you control your commander — protects your plan at zero mana cost.",
  },
  "Force of Will": {
    cat: "Disruption",
    why: "Counters a spell for free by pitching a blue card — no mana required, even on someone else's turn.",
  },
  "Narset, Parter of Veils": {
    cat: "Disruption",
    why: "Caps every opponent's extra card draw while you keep drawing freely.",
  },
  "Braids, Cabal Minion": {
    cat: "Disruption",
    why: "Forces every player to sacrifice a permanent each upkeep, which usually hurts opponents far more than you.",
  },
  "Opposition Agent": {
    cat: "Disruption",
    why: "Hijacks every opponent's tutor effect, redirecting what they find to you instead.",
  },
  "Orcish Bowmasters": {
    cat: "Disruption",
    why: "A free-ish flash threat that punishes opponents' extra card draw with direct damage.",
  },
  "Tergrid, God of Fright // Tergrid's Lantern": {
    cat: "Disruption",
    why: "Turns every opponent's own sacrifice or discard effects into free permanents for you.",
  },
  "Aura Shards": {
    cat: "Disruption",
    why: "Destroys an artifact or enchantment every time you play a creature — relentless, ongoing removal.",
  },
  "Grand Arbiter Augustin IV": {
    cat: "Disruption",
    why: "Makes your own spells cheaper while taxing every spell your opponents cast.",
  },
  "Notion Thief": {
    cat: "Disruption",
    why: "Redirects every extra card an opponent would draw straight into your own hand instead.",
  },
  "Glacial Chasm": {
    cat: "Disruption",
    why: "Prevents all damage to you for as long as you can pay its steep upkeep — a near-total shield.",
  },
  "The Tabernacle at Pendrell Vale": {
    cat: "Disruption",
    why: "Taxes every creature on the battlefield each upkeep, which usually punishes creature-heavy opponents far more than you.",
  },
  // ---- Tutors (15) ----
  "Enlightened Tutor": {
    cat: "Tutors",
    why: "Finds any artifact or enchantment on demand, including combo pieces and stax locks.",
  },
  "Gifts Ungiven": {
    cat: "Tutors",
    why: "Effectively tutors up to four specific cards at once, setting up powerful two-card combos.",
  },
  Intuition: {
    cat: "Tutors",
    why: "Finds three specific cards at once, often abused to guarantee a key combo piece regardless of what's chosen.",
  },
  "Mystical Tutor": {
    cat: "Tutors",
    why: "Finds any instant or sorcery on demand, turning a 60-card library into a toolbox.",
  },
  "Demonic Consultation": {
    cat: "Tutors",
    why: "A one-mana instant that exiles your library down to a named card; with Thassa's Oracle it empties the library and wins on the spot.",
  },
  "Demonic Tutor": {
    cat: "Tutors",
    why: "The gold standard unconditional tutor — any card, straight to hand, for two mana.",
  },
  Entomb: {
    cat: "Tutors",
    why: "Puts any card from your library straight into your graveyard for one mana: in a reanimator deck that is a tutor for your best creature.",
  },
  "Imperial Seal": {
    cat: "Tutors",
    why: "Unconditional tutor to the top of your library, the same effect as Vampiric Tutor with no shuffle risk.",
  },
  "Tainted Pact": {
    cat: "Tutors",
    why: "Instant-speed digging for one card that can also exile your whole library, the other half of the Thassa's Oracle win.",
  },
  "Vampiric Tutor": {
    cat: "Tutors",
    why: "Finds any card at instant speed for one mana and 2 life — extremely efficient and flexible.",
  },
  Gamble: {
    cat: "Tutors",
    why: "Finds any card for one mana, with a real but often manageable discard risk.",
  },
  "Crop Rotation": {
    cat: "Tutors",
    why: "Instant-speed land tutor, usually used to find a specific combo or utility land immediately.",
  },
  "Natural Order": {
    cat: "Tutors",
    why: "Skips straight past casting cost to put a huge green creature directly onto the battlefield.",
  },
  "Survival of the Fittest": {
    cat: "Tutors",
    why: "Repeatable creature tutor every turn for a single green mana — an engine, not a one-shot.",
  },
  "Worldly Tutor": {
    cat: "Tutors",
    why: "Finds any creature card on demand, setting up key threats or combo pieces.",
  },
  // ---- Resource Advantage (11) ----
  "Smothering Tithe": {
    cat: "Resource advantage",
    why: "Generates a steady stream of Treasure every time an opponent draws, unless they pay a tax most can't sustain.",
  },
  "Mana Drain": {
    cat: "Resource advantage",
    why: "Counters any spell for two mana and hands you that much colorless mana next turn, so stopping a big threat also ramps you.",
  },
  "Rhystic Study": {
    cat: "Resource advantage",
    why: "Free card every time an opponent casts a spell, unless they pay a tax most tables can't afford to pay every turn.",
  },
  "Bolas's Citadel": {
    cat: "Resource advantage",
    why: "Lets you cast straight off the top of your library, often chaining into an explosive turn.",
  },
  Griselbrand: {
    cat: "Resource advantage",
    why: "Pay 7 life to draw 7 cards, again and again: from 40 life it refills your hand several times, and lifelink pays some of it back.",
  },
  Necropotence: {
    cat: "Resource advantage",
    why: "Converts life total directly into a huge hand of cards, often refilling to full grip in one turn.",
  },
  "Jeska's Will": {
    cat: "Resource advantage",
    why: "Explosive burst of red mana plus card selection, doubled if you control your commander.",
  },
  "Seedborn Muse": {
    cat: "Resource advantage",
    why: "Untaps all your permanents on every other player's turn, effectively doubling your available mana and blockers.",
  },
  "Sylvan Primordial": {
    cat: "Resource advantage",
    why: "Destroys a noncreature permanent of each opponent as it enters and puts that many lands onto your battlefield: removal and ramp in one card.",
  },
  "Field of the Dead": {
    cat: "Resource advantage",
    why: "Passively generates a 2/2 army out of an ordinary land base once your land count builds up.",
  },
  "The One Ring": {
    cat: "Resource advantage",
    why: "Total protection for a turn plus a snowballing card-draw engine that's brutally hard to remove in time.",
  },
  // ---- Permanent Fast Mana (12) ----
  "Serra's Sanctum": {
    cat: "Permanent fast mana",
    why: "Mana output scales with enchantment count — can produce enormous white mana in the right deck.",
  },
  "Gaea's Cradle": {
    cat: "Permanent fast mana",
    why: "Mana output scales directly with your board — can produce enormous amounts of green mana in a wide deck.",
  },
  "Ancient Tomb": {
    cat: "Permanent fast mana",
    why: "Two colorless mana from a land a turn early — classic fast-mana acceleration.",
  },
  "Chrome Mox": {
    cat: "Permanent fast mana",
    why: "Free mana rock at the cost of exiling a card from hand — pure acceleration.",
  },
  "Gemstone Caverns": {
    cat: "Permanent fast mana",
    why: "When you don't go first it starts the game on the battlefield as an extra mana source, which in a four-player pod is most games.",
  },
  "Grim Monolith": {
    cat: "Permanent fast mana",
    why: "Three colorless mana well ahead of curve, refillable for more later.",
  },
  "Lion's Eye Diamond": {
    cat: "Permanent fast mana",
    why: "Converts your whole hand into three mana instantly — a classic storm-combo enabler.",
  },
  "Mana Vault": {
    cat: "Permanent fast mana",
    why: "Three colorless mana a turn early, well before your land count could otherwise produce it.",
  },
  "Mishra's Workshop": {
    cat: "Permanent fast mana",
    why: "Three mana from one land for artifacts — the backbone of the fastest artifact-based starts.",
  },
  "Mox Amber": {
    cat: "Permanent fast mana",
    why: "A free mana source whenever you control a legendary creature or planeswalker, which your commander usually is.",
  },
  "Mox Diamond": {
    cat: "Permanent fast mana",
    why: "Turn-one mana rock at the cost of a land card from hand — explosive early acceleration.",
  },
  "Mox Opal": {
    cat: "Permanent fast mana",
    why: "A free mana source from turn one in any deck with a few cheap artifacts.",
  },
  // ---- Combo Pieces (4) ----
  "Displacer Kitten": {
    cat: "Combo pieces",
    why: "Flickers a permanent each time you cast a noncreature spell, turning cheap artifacts and mana rocks into infinite loops.",
  },
  "Thassa's Oracle": {
    cat: "Combo pieces",
    why: "Wins the game outright if your library is empty or small enough — a core combo finisher.",
  },
  "Ad Nauseam": {
    cat: "Combo pieces",
    why: "Draws cards until you choose to stop, often chaining into a combo kill the same turn.",
  },
  "Underworld Breach": {
    cat: "Combo pieces",
    why: "Turns your graveyard into a reusable spell engine, the backbone of many storm/combo kills.",
  },
};

/** The Game Changers in the Permanent Fast Mana category (Brackets update, Dec 14, 2026). */
export const PERMANENT_FAST_MANA: ReadonlySet<string> = new Set(
  Object.entries(GAME_CHANGER_REASONS)
    .filter(([, r]) => r.cat === "Permanent fast mana")
    .map(([name]) => name),
);
