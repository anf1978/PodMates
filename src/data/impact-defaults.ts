// Default "impact cards": cards that are near-universal in competitive (cEDH)
// lists yet almost never appear in precons or tuned Bracket 4 decks, and are NOT
// Game Changers, so they add signal the Game Changer count cannot see. Fitted by
// pipelines/reference-corpus/impact-cards.mjs from the stored reference decks
// (>= 7 of 20 cEDH lists, at most 2 of 30 tuned lists, at most 1 precon; lands
// only when they are fast mana), ordered by cEDH play. Its test fails when this
// table and the rule disagree. First fitted Oct 12, 2026 on the October lists;
// re-fitted Nov 28, 2026 (058) and Dec 15, 2026 (115: Gemstone Caverns, Mox Opal,
// Mox Amber and Tainted Pact became Game Changers). Refitting moves Power: an /engine-change. Pods
// can propose their own list; that only ever feeds the separate "Pod view" Power
// figure, never the standard radar, Spark or bands.
export const DEFAULT_IMPACT_CARDS: readonly string[] = [
  "Pact of Negation",
  "Flusterstorm",
  "Mental Misstep",
  "Ragavan, Nimble Pilferer",
  "Simian Spirit Guide",
  "Mindbreak Trap",
  "Rite of Flame",
  "Borne Upon a Wind",
  "Redirect Lightning",
  "Silence",
  "City of Traitors",
  "Pyroblast",
  "Springleaf Drum",
  "Brain Freeze",
  "Chain of Vapor",
  "Commandeer",
  "Final Fortune",
  "Hexing Squelcher",
  "Ranger-Captain of Eos",
  "Elvish Spirit Guide",
  "Flare of Duplication",
  "Mockingbird",
  "Red Elemental Blast",
  "Tataru Taru",
];
