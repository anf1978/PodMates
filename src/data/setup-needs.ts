// Setup needs PodMates checks (099): Commander Spellbook writes them after "You have a way to" in a
// combo's prerequisites. Each rule matches the need's wording and says which card meets it, from its
// rules text (`o`, where "~" stands for "this creature") and type line (`t`). Matched against the deck's
// other cards, never the combo's own pieces. Needs no rule matches are shown on the line, unchecked.
// Ordered by how many win-or-warp combos used them in the Dec 7, 2026 export.

export interface SetupNeedRule {
  /** Matches the need's wording ("gain life"). */
  need: RegExp;
  /** True when a card with this rules text and type line meets the need. */
  meets: (o: string, t: string) => boolean;
}

const has = (re: RegExp) => (o: string) => re.test(o);
const GAIN_LIFE =
  /\byou gain (?:\d+|x|that much|an amount of|life)|\blifelink\b|\bgain \d+ life\b/i;
const MAKES_CREATURE = /\bcreate[^.]*\bcreature tokens?\b/i;
const MAKES_ARTIFACT =
  /\bcreate[^.]*\b(?:treasure|clue|food|blood|gold|powerstone|map|artifact)\b[^.]*\btokens?\b/i;

export const SETUP_NEEDS: readonly SetupNeedRule[] = [
  // 1,256 combos (Sanguine Bond style drains, Spider-Man and Sickbay loops).
  { need: /^gain (?:any amount of )?life$/, meets: has(GAIN_LIFE) },
  // 641 (Laboratory Maniac lines).
  {
    need: /^draw a card$/,
    meets: has(/\bdraws? (?:a|one|two|three|four|x|\d+) cards?\b|\bdraw cards\b/i),
  },
  // 565: any creature spell or creature-token maker.
  {
    need: /^cause a creature to enter the battlefield(?: under your control)?$/,
    meets: (o, t) => /\bcreature\b/i.test(t) || MAKES_CREATURE.test(o),
  },
  // 109: any artifact spell or artifact-token maker.
  {
    need: /^cause an artifact to enter the battlefield under your control$/,
    meets: (o, t) => /\bartifact\b/i.test(t) || MAKES_ARTIFACT.test(o),
  },
  // 69 and many more, each naming its own card: "give Walking Ballista lifelink".
  {
    need: /^give .+ lifelink$/,
    meets: has(
      /\b(?:gains?|have|has)\b[^.]*\blifelink\b|\b(?:equipped|enchanted) creature (?:gets [^.]* and )?has\b[^.]*\blifelink\b/i,
    ),
  },
  // 52.
  {
    need: /^put a \+1\/\+1 counter on a creature you control$/,
    meets: has(/\bput (?:a|one|two|three|x|\d+|that many) \+1\/\+1 counters? on\b/i),
  },
  // 29: any land, or a card that puts lands onto the battlefield.
  {
    need: /^cause a land to enter the battlefield under your control$/,
    meets: (o, t) => /\bland\b/i.test(t) || /\blands? cards?[^.]*onto the battlefield\b/i.test(o),
  },
  // 12.
  { need: /^lose life$/, meets: has(/\byou lose (?:\d+|x) life\b|\bpay (?:\d+|x) life\b/i) },
  // 7.
  {
    need: /^deal damage to an opponent$/,
    meets: has(
      /\bdeals? (?:\d+|x) damage to (?:any target|each opponent|target (?:player|opponent)|each player)\b/i,
    ),
  },
  // 5.
  {
    need: /^kill a creature$/,
    meets: has(
      /\b(?:destroy|exile) target (?:\w+ )?creature\b|\bdeals? (?:\d+|x) damage to (?:any target|target creature)\b|\bsacrifice (?:a|another) creature\b/i,
    ),
  },
  { need: /^create a creature token this turn$/, meets: has(MAKES_CREATURE) },
];
