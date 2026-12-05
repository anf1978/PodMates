# Mana Maelstrom: design proposal

Status: **Agreed and built** (`docs/changes/065_feature_maelstrom.md`). Proposed 2026-12-01; decisions taken
2026-12-02 (section 8). The catalogue's source of truth is now `src/data/maelstrom-boons.ts`, where some wording
was tightened for play (for example, Grand Bazaar and Eye of the Storm say that Maelstrom draws the extra Boons).

## 1. The idea in one paragraph

After a Gathering's battle is charted, the host taps **Unleash the Storm**. Mana Maelstrom opens as a turn tracker for
the table. At each player's upkeep, the phone is passed to them. They enter how much mana they have available, and
Maelstrom rolls them a **Boon**. The Boon "goes on the stack": the player reads it out and priority passes around the
table. When everyone has passed, the player taps **Resolve** and the effect happens in the real game. How strong the
Boon is (its **tier**) depends on how far behind the strongest deck the player is, in deck power and in mana on board.
Dice set the numbers, from d3 to d100.

## 2. Thesis: what belongs in each tier

A Boon is a free spell that nobody paid for. The fair way to size one is by **what a card with the same effect would
cost**, and by **how far it moves the game**:

| Tier            | When                                        | Card-cost equivalent | What it should do                                                                                                                                                                                                                           |
| --------------- | ------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Lesser**      | Narrow gap (close game)                     | 1–2 mana             | **Smooth the draw, don't change the board.** Cantrips, scry, one land, a small token, a minor pump or ping. You'd notice it, but it never decides a game. The leader still gets these, so nobody is left out.                               |
| **Generous**    | Considerable gap (one deck is pulling away) | 3–5 mana             | **A real card's worth of value.** Two-for-one effects: Cultivate, draw three, a tutor to hand, clean single-target removal, a reanimation, a flock of fliers, a one-turn-cycle shield or tax on the leader.                                 |
| **Extravagant** | Vast gap (a stomp in progress)              | 6+ mana / bombs      | **Swing the game back, but don't end it.** Board-level effects: extra turn, mass reanimation, stealing a permanent, one-sided removal aimed at the leader, emblems, free spells. No "you win the game", no effect that's lethal on its own. |

Three design rules apply to all of them:

1. **Catch-up, not kingmaking.** Hostile Boons aim at **the Archmage** (the player with the strongest deck) or let
   the player choose a target. A lesser Boon never hurts a specific opponent by much.
2. **Everything is MTG-native.** Each Boon is written as Oracle-style rules text that resolves with real game objects
   (tokens, counters, emblems, the monarch, the initiative), so no rulings are invented at the table. "Until your
   next turn" is the longest duration, except for the few Extravagant emblems and artifacts.
3. **Dice make variety, not chaos.** A die changes a number (how many tokens, how much damage, the mana value cap),
   never whether the Boon works at all. The bigger dice (d12, d20, d100) appear mostly in the Extravagant tier, so
   rolling a d20 feels like an event.

**Coverage.** The catalogue spans 14 effect families: mana and ramp; draw and card selection; tutors; recursion;
tokens; counters and pump; removal; counter-magic; protection; life; combat; disruption and tax; copy and extra
phases or turns; and wild or chaos effects. It also brings in keyword mechanics: explore, venture, surveil,
proliferate, goad, cascade, flashback, the monarch, the initiative, emblems, Clues, Food and Treasures.

## 3. How the tier is chosen

Everything comes from data the app already has. **Command Spark** (the 1–10 deck score) is on every deck in the Pod
Comparison, and the five axis scores sit beside it. The only new input is the mana count.

**Deck gap** = the Archmage's Spark minus this player's Spark. (The Pod Comparison already calls a spread of 0.8
"well balanced" and 1.6 "high variance", so the bands below sit around those values.)

| Spark gap | < 0.6 | 0.6–1.19 | 1.2–1.99 | ≥ 2.0 |
| --------- | ----- | -------- | -------- | ----- |
| Points    | 0     | 1        | 2        | 3     |

**Mana gap** = the highest "mana available at start of turn" any opponent entered on their most recent turn, minus
what this player just entered.

| Mana gap | ≤ 1 | 2–3 | 4–5 | ≥ 6 |
| -------- | --- | --- | --- | --- |
| Points   | 0   | 1   | 2   | 3   |

(Since `082` the gaps set the odds of each tier and the tier is rolled; see that change doc.) **Tier** from the total: **0–1 Lesser · 2–3 Generous · 4–6 Extravagant.** Then the player rolls a **d20 Storm
Surge**: a natural 20 raises the tier one step (removed in `078`). In the first round, before others have entered mana, only the deck
gap counts.

**Which Boon.** Within a tier, the deck's stats also steer the draw. Maelstrom finds the axis where this deck trails
the Archmage most and doubles the weight of the matching families:

| Weakest axis vs the leader | Favoured families             |
| -------------------------- | ----------------------------- |
| Speed                      | Mana and ramp, extra phases   |
| Consistency                | Draw, card selection, tutors  |
| Versatility                | Recursion, copy, wild         |
| Disruption                 | Removal, disruption, counters |
| Power Level                | Tokens, pump, combat          |

Mythic Boons have a third of the usual weight (about a 1-in-13 chance per Extravagant Boon). A player never sees the
same Boon twice in one game. Players roll real dice: the Boon card names each die to roll, and the Storm Surge is the player's own d20 (`067`).

## 4. The table flow

1. **Unleash the Storm** (a host-only button under a charted Gathering battle). Maelstrom lists the charted decks in Spark
   order. The host sets the seat order and who goes first.
2. **Upkeep screen** for the active player: "Mana available at the start of your upkeep?" with a large number
   stepper. It also shows the other players' last entries.
3. **Roll**: the tier is shown with its reason ("Spark gap 1.4, mana gap 3 → Generous"), then the Surge d20, then the
   Boon card naming the dice to roll.
4. **On the stack**: the Boon is a triggered ability. It resolves when every player passes priority, and anything
   that counters an ability (like Stifle) can counter it. The card shows **Resolve** and **Countered**. The rare
   **Mythic** Boons (marked ★ below) say "This ability can't be countered" and have no Countered button.
5. **Next player** moves to the next seat. A small log keeps every Boon from the game, and **End the Storm** closes it.

The game state lives in memory, with a `sessionStorage` copy so an accidental reload doesn't lose a game. Nothing is
written to Firestore. One phone is passed around; syncing several phones would need new Firestore paths and rules,
which is a separate decision.

## 5. The Boon catalogue (150)

"You" is the Boon's player. "The Archmage" is the opponent whose deck has the highest Spark. Write `dN` as "roll an
N-sided die". Roll once per Boon and use that one result everywhere the Boon mentions it.

### Lesser (50)

| #   | Boon               | Effect                                                                                                                                | Family     |
| --- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| L1  | Stray Mote         | Add d3 mana of any one color. It doesn't empty from your pool until end of turn.                                                      | Mana       |
| L2  | Wild Sprout        | Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.                                          | Mana       |
| L3  | Spark Ember        | Create a Treasure token.                                                                                                              | Mana       |
| L4  | Lodestone Discount | The next spell you cast this turn costs {d3} less to cast (generic mana only).                                                        | Mana       |
| L5  | Untapped Root      | Untap up to two lands you control.                                                                                                    | Mana       |
| L6  | Fertile Shard      | You may put a land card from your hand onto the battlefield.                                                                          | Mana       |
| L7  | Glimmer of Insight | Scry d4, then draw a card.                                                                                                            | Draw       |
| L8  | Whispered Page     | Draw a card. Roll a d6; on a 6, draw another.                                                                                         | Draw       |
| L9  | Tidecaller's Sift  | Surveil d4.                                                                                                                           | Draw       |
| L10 | Rummage            | Discard up to two cards, then draw that many.                                                                                         | Draw       |
| L11 | Peek the Pile      | Look at the top d6 cards of your library. Put one into your hand and the rest on the bottom in a random order.                        | Draw       |
| L12 | Prying Eye         | Look at the Archmage's hand, then scry 2.                                                                                             | Draw       |
| L13 | Echo of Memory     | Exile the top card of your library. You may play it until the end of your next turn.                                                  | Draw       |
| L14 | Shallow Grave      | Return a creature card with mana value d4 or less from your graveyard to your hand.                                                   | Recursion  |
| L15 | Recollection       | Return an instant or sorcery card with mana value d4 or less from your graveyard to your hand.                                        | Recursion  |
| L16 | Salvage            | Return an artifact or enchantment card with mana value 3 or less from your graveyard to your hand.                                    | Recursion  |
| L17 | Rekindle the Field | Return a land card from your graveyard to the battlefield tapped.                                                                     | Recursion  |
| L18 | Squire Call        | Create d3 1/1 white Soldier creature tokens.                                                                                          | Tokens     |
| L19 | Spirit Wisp        | Create a 1/1 white Spirit creature token with flying.                                                                                 | Tokens     |
| L20 | Clue Trail         | Create a Clue token.                                                                                                                  | Tokens     |
| L21 | Food Cache         | Create d3 Food tokens.                                                                                                                | Tokens     |
| L22 | Wandering Thopter  | Create a 1/1 colorless Thopter artifact creature token with flying.                                                                   | Tokens     |
| L23 | Brief Vigor        | Put a +1/+1 counter on each of up to d3 creatures you control.                                                                        | Counters   |
| L24 | Battle Hymn        | Creatures you control get +1/+0 until end of turn.                                                                                    | Counters   |
| L25 | Proliferate Pulse  | Proliferate.                                                                                                                          | Counters   |
| L26 | Pathfinder's Step  | A creature you control explores.                                                                                                      | Counters   |
| L27 | Heroic Surge       | A creature you control gets +d6/+0 and gains trample until end of turn.                                                               | Counters   |
| L28 | Ember Jab          | Deal d4 damage to a creature or planeswalker an opponent controls.                                                                    | Removal    |
| L29 | Rust Echo          | Destroy an artifact or enchantment with mana value d4 or less.                                                                        | Removal    |
| L30 | Frost Snare        | Tap a creature. It doesn't untap during its controller's next untap step.                                                             | Removal    |
| L31 | Weakening Hex      | A creature gets -d3/-d3 until end of turn.                                                                                            | Removal    |
| L32 | Tidal Nudge        | Return a nonland permanent with mana value 2 or less to its owner's hand.                                                             | Removal    |
| L33 | Ward Glyph         | A permanent you control gains hexproof until your next turn.                                                                          | Protection |
| L34 | Feather Shield     | Prevent the next d6 damage that would be dealt to you before your next turn.                                                          | Protection |
| L35 | Stalwart Stance    | A creature you control gains indestructible until your next turn.                                                                     | Protection |
| L36 | Graveward          | Exile up to d3 cards from graveyards.                                                                                                 | Disruption |
| L37 | Wellspring Sip     | You gain d6 life.                                                                                                                     | Life       |
| L38 | Leech Breath       | Each opponent loses 1 life. You gain life equal to the life lost this way.                                                            | Life       |
| L39 | Drain Dart         | The Archmage loses d4 life and you gain that much life.                                                                               | Life       |
| L40 | Fleetfoot          | A creature you control gains haste and vigilance until end of turn.                                                                   | Combat     |
| L41 | Shadowstep         | A creature you control with power 3 or less can't be blocked this turn.                                                               | Combat     |
| L42 | Vampire's Edge     | A creature you control gains first strike and lifelink until end of turn.                                                             | Combat     |
| L43 | Goad Whisper       | Goad a creature an opponent controls.                                                                                                 | Combat     |
| L44 | Tithe of Delay     | The first spell the Archmage casts during their next turn costs {d3} more.                                                            | Disruption |
| L45 | Muddled Thoughts   | The Archmage discards a card of their choice.                                                                                         | Disruption |
| L46 | Mill Gust          | A player of your choice mills d6 cards.                                                                                               | Disruption |
| L47 | Fortune's Spinner  | Roll a d6. 1–2: create a Treasure. 3–4: draw a card. 5–6: create a 2/2 green Bear creature token.                                     | Wild       |
| L48 | Mirror Glint       | When you next cast an instant or sorcery spell with mana value 2 or less this turn, copy it. You may choose new targets for the copy. | Copy       |
| L49 | Delver's Call      | Venture into the dungeon.                                                                                                             | Wild       |
| L50 | Planar Flicker     | Exile a creature you control, then return it to the battlefield under its owner's control.                                            | Wild       |

### Generous (50)

| #   | Boon                | Effect                                                                                                                                                                                        | Family     |
| --- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| G1  | Verdant Path        | Search for up to two basic land cards. Put one onto the battlefield tapped and the other into your hand, then shuffle.                                                                        | Mana       |
| G2  | Gilded Cache        | Create d4 Treasure tokens.                                                                                                                                                                    | Mana       |
| G3  | Leyline Tap         | Until end of turn, whenever you tap a land for mana, add one more mana of any type that land produced.                                                                                        | Mana       |
| G4  | Maelstrom Shard     | Create a colorless artifact token named Maelstrom Shard with "{T}: Add one mana of any color in your commander's color identity."                                                             | Mana       |
| G5  | Bountiful Rite      | The next d3 spells you cast this turn each cost {1} less.                                                                                                                                     | Mana       |
| G6  | Twinned Spell       | When you next cast an instant or sorcery spell this turn, copy it. You may choose new targets for the copy.                                                                                   | Copy       |
| G7  | Torrent of Thought  | Draw d4 cards, then draw one more.                                                                                                                                                            | Draw       |
| G8  | Seer's Bargain      | Look at the top five cards of your library. Put two into your hand and the rest on the bottom in any order.                                                                                   | Draw       |
| G9  | Phantasmal Library  | Exile the top d4 cards of your library. Until the end of your next turn, you may play those cards.                                                                                            | Draw       |
| G10 | Echoing Insight     | Whenever you cast one of your next d3 spells this turn, draw a card.                                                                                                                          | Draw       |
| G11 | Fresh Fortune       | Discard your hand, then draw that many cards plus one.                                                                                                                                        | Draw       |
| G12 | Toll of Knowledge   | Until your next turn, whenever an opponent casts a spell, you draw a card unless that player pays {1}.                                                                                        | Draw       |
| G13 | Guided Hand         | Search your library for a creature card, reveal it, put it into your hand, then shuffle.                                                                                                      | Tutor      |
| G14 | Artificer's Request | Search your library for an artifact or enchantment card, reveal it, put it into your hand, then shuffle.                                                                                      | Tutor      |
| G15 | Scholar's Request   | Search your library for an instant or sorcery card, reveal it, put it into your hand, then shuffle.                                                                                           | Tutor      |
| G16 | Cartographer        | Search your library for any land card, put it onto the battlefield untapped, then shuffle.                                                                                                    | Tutor      |
| G17 | Second Dawn         | Return a creature card with mana value d6 or less from your graveyard to the battlefield.                                                                                                     | Recursion  |
| G18 | Eternal Archive     | Return up to d3 permanent cards from your graveyard to your hand.                                                                                                                             | Recursion  |
| G19 | Flashback Surge     | An instant or sorcery card in your graveyard gains flashback until end of turn. Its flashback cost is its mana cost.                                                                          | Recursion  |
| G20 | Cascading Current   | The next spell you cast this turn has cascade.                                                                                                                                                | Wild       |
| G21 | Wolf Pack           | Create d4 2/2 green Wolf creature tokens.                                                                                                                                                     | Tokens     |
| G22 | Drake Brood         | Create two 2/2 blue Drake creature tokens with flying.                                                                                                                                        | Tokens     |
| G23 | Mirror Image        | Create a token that's a copy of a creature you control, except it isn't legendary.                                                                                                            | Copy       |
| G24 | Golem Forge         | Roll a d6 and create an X/X colorless Golem artifact creature token, where X is the result plus 1.                                                                                            | Tokens     |
| G25 | Spectral Host       | Create d3 1/1 white Spirit creature tokens with flying. They gain haste until end of turn.                                                                                                    | Tokens     |
| G26 | Storm Anthem        | Creatures you control get +1/+1 until your next turn.                                                                                                                                         | Counters   |
| G27 | Bloom of Strength   | Distribute d4 +1/+1 counters among creatures you control.                                                                                                                                     | Counters   |
| G28 | Double Pulse        | Proliferate twice.                                                                                                                                                                            | Counters   |
| G29 | Monarch's Mantle    | You become the monarch.                                                                                                                                                                       | Wild       |
| G30 | Undercity Claim     | You take the initiative.                                                                                                                                                                      | Wild       |
| G31 | Exile Light         | Exile a creature. Its controller gains life equal to its power.                                                                                                                               | Removal    |
| G32 | Shatter Pulse       | Destroy an artifact or enchantment.                                                                                                                                                           | Removal    |
| G33 | Unmaking            | Destroy a nonland permanent with mana value d6 or less that an opponent controls.                                                                                                             | Removal    |
| G34 | Spin into Myth      | Put a nonland permanent on top of its owner's library.                                                                                                                                        | Removal    |
| G35 | Lightning Arc       | Deal d8 damage divided as you choose among any number of creatures and/or planeswalkers.                                                                                                      | Removal    |
| G36 | Mana Leak Mirage    | The first time an opponent casts a spell before your next turn, counter it unless its controller pays {d4}.                                                                                   | Counter    |
| G37 | Aegis of Storms     | Creatures you control gain hexproof until your next turn.                                                                                                                                     | Protection |
| G38 | Haven Fog           | Prevent all combat damage that would be dealt to you and planeswalkers you control until your next turn.                                                                                      | Protection |
| G39 | Ghostly Bulwark     | Creatures you control gain indestructible until your next turn.                                                                                                                               | Protection |
| G40 | Veiled Commander    | You and your commander gain hexproof until your next turn.                                                                                                                                    | Protection |
| G41 | Healing Torrent     | Roll a d10. You gain twice that much life.                                                                                                                                                    | Life       |
| G42 | Life Siphon         | Each opponent loses d4 life. You gain life equal to the total life lost this way.                                                                                                             | Life       |
| G43 | Battle Fury         | Creatures you control get +2/+0 and gain trample until end of turn.                                                                                                                           | Combat     |
| G44 | Phantom Raid        | Up to d3 creatures you control can't be blocked this turn.                                                                                                                                    | Combat     |
| G45 | Mass Goad           | Goad each creature the Archmage controls.                                                                                                                                                     | Combat     |
| G46 | Embargo             | Until your next turn, spells the Archmage casts cost {2} more.                                                                                                                                | Disruption |
| G47 | Mindscour           | The Archmage reveals their hand. You choose a nonland card from it. They discard that card.                                                                                                   | Disruption |
| G48 | Stasis Lock         | Up to d3 permanents the Archmage controls don't untap during their next untap step.                                                                                                           | Disruption |
| G49 | Threaten the Storm  | Gain control of a creature an opponent controls until end of turn. Untap it. It gains haste until end of turn.                                                                                | Wild       |
| G50 | Storm Spinner       | Roll a d6. 1: create three Treasures. 2: draw three cards. 3: create three 2/2 Wolves. 4: destroy a nonland permanent with mana value 4 or less. 5: gain 10 life. 6: choose one of the above. | Wild       |

### Extravagant (50)

★ = Mythic: a third as likely to be drawn, and can't be countered.

| #   | Boon                     | Effect                                                                                                                                                                                                    | Family      |
| --- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| X1  | Mana Geyser              | Roll a d10. Add that much mana in any combination of colors. It doesn't empty from your pool until end of turn.                                                                                           | Mana        |
| X2  | Primal Bloom             | Search your library for up to three land cards, put them onto the battlefield untapped, then shuffle.                                                                                                     | Mana        |
| X3  | Maelstrom Engine         | Create a colorless artifact token named Maelstrom Engine with "{T}: Add two mana of any one color in your commander's color identity."                                                                    | Mana        |
| X4  | Free Rein                | Roll a d8. You may cast a spell with mana value up to the result from your hand without paying its mana cost.                                                                                             | Mana        |
| X5  | Cost Collapse            | Roll a d4. This turn, spells you cast cost that much less to cast (generic mana only).                                                                                                                    | Mana        |
| X6  | Font of Revelation       | Roll a d8. Draw that many cards, then draw one more. You have no maximum hand size until your next turn.                                                                                                  | Draw        |
| X7  | Personal Wheel           | Discard your hand, then draw seven cards.                                                                                                                                                                 | Draw        |
| X8  | Oracle's Hoard           | Look at the top ten cards of your library. Put d4 + 1 of them into your hand and the rest into your graveyard.                                                                                            | Draw        |
| X9  | Arcane Reservoir         | Until your next turn, whenever you cast a spell, draw a card.                                                                                                                                             | Draw        |
| X10 | ★ Perfect Answer         | Search your library for up to two cards, put them into your hand, then shuffle.                                                                                                                           | Tutor       |
| X11 | Summoner's Calling       | Roll a d10. Search your library for a creature card with mana value up to the result and put it onto the battlefield.                                                                                     | Tutor       |
| X12 | Planar Requisition       | Roll a d8. Search your library for an artifact or enchantment card with mana value up to the result and put it onto the battlefield.                                                                      | Tutor       |
| X13 | Mass Resurrection        | Roll a d4. Return all creature cards with mana value up to the result from your graveyard to the battlefield.                                                                                             | Recursion   |
| X14 | Return of the Fallen     | Return up to d3 permanent cards from your graveyard to the battlefield.                                                                                                                                   | Recursion   |
| X15 | Living Archive           | Until your next turn, you may play lands and cast spells from your graveyard. A card cast this way is exiled instead of going anywhere else.                                                              | Recursion   |
| X16 | ★ Unleashed Commander    | Put your commander onto the battlefield from the command zone. It gains haste. (Commander tax doesn't increase.)                                                                                          | Recursion   |
| X17 | Dragon's Brood           | Create d3 4/4 red Dragon creature tokens with flying.                                                                                                                                                     | Tokens      |
| X18 | Legion Muster            | Roll a d12. Create that many 1/1 white Soldier creature tokens. They gain haste until end of turn.                                                                                                        | Tokens      |
| X19 | Titan Forge              | Roll a d6. Create an X/X green Avatar creature token with trample, where X is the result plus 6.                                                                                                          | Tokens      |
| X20 | Mirror Legion            | For each of up to d4 nonland permanents you control, create a token that's a copy of it, except it isn't legendary.                                                                                       | Copy        |
| X21 | Stolen Shadows           | Create a token that's a copy of a creature an opponent controls, except it isn't legendary. It gains haste.                                                                                               | Copy        |
| X22 | ★ Crown of the Maelstrom | You get an emblem with "Creatures you control get +1/+1."                                                                                                                                                 | Counters    |
| X23 | Overflowing Vessel       | Until your next turn, if one or more counters would be put on a permanent you control, twice that many are put on it instead.                                                                             | Counters    |
| X24 | Ultimatum Spark          | Roll a d4. Put that many +1/+1 counters on each creature you control and that many loyalty counters on each planeswalker you control.                                                                     | Counters    |
| X25 | Unravelling              | Destroy up to d3 nonland permanents your opponents control.                                                                                                                                               | Removal     |
| X26 | Oblivion Roll            | Roll a d6. Exile each nonland permanent your opponents control with mana value equal to the result.                                                                                                       | Removal     |
| X27 | Tribute to the Storm     | The Archmage sacrifices a creature, an artifact, an enchantment and a planeswalker.                                                                                                                       | Removal     |
| X28 | Thunder Judgment         | Roll a d20. Deal that much damage divided as you choose among any number of creatures, planeswalkers and opponents.                                                                                       | Removal     |
| X29 | ★ Steal Thunder          | Roll a d8. Gain control of a nonland permanent with mana value up to the result that an opponent controls.                                                                                                | Removal     |
| X30 | Ebb Tide                 | Roll a d4. Return each nonland permanent the Archmage controls with mana value up to the result to its owner's hand.                                                                                      | Removal     |
| X31 | Storm's Sanctuary        | Permanents you control gain hexproof and indestructible until your next turn.                                                                                                                             | Protection  |
| X32 | ★ Platinum Shell         | Until your next turn, you can't lose the game and your opponents can't win the game.                                                                                                                      | Protection  |
| X33 | Spell Ward               | Until your next turn, the first two spells an opponent casts that target you or a permanent you control are countered.                                                                                    | Counter     |
| X34 | Font of Life             | If your life total is below your starting life total, it becomes your starting life total. Otherwise, roll a d20 and gain that much life.                                                                 | Life        |
| X35 | Soul Siphon              | Roll a d10. Each opponent loses that much life. You gain life equal to the total life lost this way.                                                                                                      | Life        |
| X36 | Second Onslaught         | After the first combat phase this turn, there is an additional combat phase followed by an additional main phase. Untap all creatures you control at the start of that combat.                            | Extra phase |
| X37 | Unstoppable Host         | Creatures you control get +d4/+0 and gain trample and haste until end of turn.                                                                                                                            | Combat      |
| X38 | Grand Goad               | Goad each creature your opponents control. Until your next turn, creatures can't attack you.                                                                                                              | Combat      |
| X39 | ★ Time Freeze            | The Archmage skips their next untap step.                                                                                                                                                                 | Disruption  |
| X40 | Silence of the Storm     | Your opponents can't cast spells during your turn. Until your next turn, spells the Archmage casts cost {d3} more.                                                                                        | Disruption  |
| X41 | Mind Shatter             | Each opponent reveals their hand. For each of them, you choose a nonland card from it, and that player discards it.                                                                                       | Disruption  |
| X42 | Siphoned Library         | Exile the top d6 cards of the Archmage's library. Until your next end step, you may cast spells from among them, and you may spend mana as though it were mana of any color to cast them.                 | Disruption  |
| X43 | ★ Borrowed Time          | Take an extra turn after this one. You don't receive a Boon during it.                                                                                                                                    | Extra turn  |
| X44 | ★ Echo Chamber           | Whenever you cast an instant or sorcery spell this turn, copy it. You may choose new targets for the copies.                                                                                              | Copy        |
| X45 | Rewind the Clock         | At the beginning of your postcombat main phase this turn, untap all lands you control.                                                                                                                    | Extra phase |
| X46 | Ascendant Shift          | Sacrifice a creature you control. Reveal cards from the top of your library until you reveal a creature card with greater mana value. Put it onto the battlefield and shuffle the rest into your library. | Wild        |
| X47 | Reality Swap             | You may exchange life totals with the Archmage.                                                                                                                                                           | Wild        |
| X48 | Pandemonium              | Roll a d6. 1: each opponent sacrifices a creature. 2: each opponent mills ten cards. 3: draw three cards. 4: create a 6/6 green Wurm. 5: gain 15 life. 6: choose one of the above.                        | Wild        |
| X49 | ★ Grand Bazaar           | You get two Generous Boons as well (Maelstrom draws them).                                                                                                                                                | Wild        |
| X50 | ★ Eye of the Storm       | Roll a d100. 01–60: you get two Generous Boons. 61–95: two more Extravagant Boons are drawn; choose one. 96–00: you get two more Extravagant Boons.                                                       | Wild        |

## 6. How big it is

Measured against `npm run budget` (interim limit: under 750,000 gzip bytes of code).

| Piece                                   | Lines (est.) | Gzip (est.)  |
| --------------------------------------- | ------------ | ------------ |
| Boon catalogue (`src/data`)             | ~200         | ~7 KB        |
| Tier, dice and game-state logic         | ~300         | ~3 KB        |
| Screens (upkeep, roll, stack, log)      | ~300         | ~3 KB        |
| CSS                                     | ~150         | ~1 KB        |
| Button + lazy loader on the main bundle | ~40          | **< 0.5 KB** |
| Tests (not shipped)                     | ~350         | 0            |

That's about **14 KB gzip in total (under 2% of the code budget)**. Like PriceScry, almost all of it is a **lazy
chunk** that downloads only when someone taps Unleash the Storm, so the first page load grows by less than half a
kilobyte. No datasets, no pipelines, no Firestore, no engine change (golden snapshots unchanged).

## 7. Where it fits in the repo

```
src/data/maelstrom-boons.ts      curated table: { id, tier, name, text, family, dice[] } (exempt from 400 lines)
src/features/maelstrom/
  index.ts                       mount(host, ports) + the lazy import of the screen
  tiers.ts                       pure: Spark/mana gaps → points → tier; axis deficit → family weights
  dice.ts                        pure: names the real dice a Boon needs; random source for Boon picks
  state.ts                       pure game reducer: seats, turns, mana entries, drawn Boons, log
  maelstrom-screen.ts / view.ts   lit views: setup, upkeep, roll, stack, log
  maelstrom.css                  tokens only; <link> in index.html + vite.config.js stylesheet loop
  *.test.ts                      tier bands, no repeats per player, dice ranges, reducer
src/app/maelstrom.ts             composition root: reads podDecks() from app/battle.ts, passes
                                 { name, player, spark, scores } as a port; mounts the button
```

- **Layers hold.** The feature never imports Comparison or Chronicles; `src/app/maelstrom.ts` hands it the charted
  decks through a port. Comparison's shell gains one empty slot (`#maelstromLaunchArea`) next to
  `#battleControlsArea`.
- **Engine untouched.** Maelstrom reads `commandSpark` and the five axis scores; it never changes them.
- **Tutorial tip** in `src/features/tutorials/tips.ts`, keyed on the Maelstrom heading.
- **Docs**: `NNN_feature_maelstrom.md`, the CLAUDE.md Map, `docs/architecture.md`, and new terms in
  `docs/glossary.md` (Boon, Archmage, Storm Surge).
- **Tests**: unit tests in `check`; one `*.modules.spec.ts` e2e that charts sample decks and plays a round;
  accessibility spec extended to the Maelstrom dialog.

## 8. Decisions (2026-12-02)

1. **Archmage: both.** The deck gap is measured against the strongest deck and the mana gap against the most
   mana, which can be two different players. When a Boon says "the Archmage" and they differ, the Boon's player
   chooses between them.
2. **The Archmage gets a Boon**, usually a Lesser one, as described.
3. **Boons go on the stack as triggered abilities and can be countered.** The rarest Extravagant Boons (Mythics,
   ★) can't be countered.
4. **Launch from the Gathering**, clearly visible to the host: the panel sits at the top of the charted Gathering
   battle's results, for the host only.
