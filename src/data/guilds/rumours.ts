// War of the Guilds: the Rumours a player reads aloud about their secret task. A task has a tell; its tell
// belongs to a family. The first Rumour hints at the family, the second is plainer, and the third gives the
// tell itself. Many tasks share each tell, so a table that plays every week can't learn one from the other.
// Rumours are always true, and never give a number or a target.
import type { GuildId } from "./guilds";

export type Family = "strike" | "ruin" | "craft" | "grow" | "grave";

export const TELLS = {
  swing: ["strike", "It can't be done without attacking."],
  hit: ["strike", "Combat damage has to reach a player."],
  many: ["strike", "More than one player will feel it."],
  bleed: ["strike", "Somebody's life total has to fall."],
  clash: ["strike", "Creatures have to come to blows."],
  ruin: ["ruin", "An opponent has to lose something they control."],
  bind: ["craft", "Somebody else's permanent is about to be singled out."],
  cast: ["craft", "Pay attention to what gets cast."],
  mana: ["craft", "Count the mana being spent."],
  draw: ["craft", "Keep an eye on the top of that library."],
  tool: ["craft", "Something on the battlefield has to be used."],
  make: ["grow", "New arrivals on the battlefield will finish it."],
  swell: ["grow", "That side of the board has to get stronger."],
  land: ["grow", "Watch the lands."],
  heal: ["grow", "That life total is going up."],
  die: ["grave", "Something has to die."],
  cost: ["grave", "Something will be given up on purpose."],
  grave: ["grave", "It runs through a graveyard."],
} as const satisfies Record<string, readonly [Family, string]>;
export type Tell = keyof typeof TELLS;

/** [first Rumour, first Rumour (another wording), second Rumour] */
type Lines = readonly [string, string, string];

export const RUMOURS: Readonly<Record<GuildId, Readonly<Record<Family, Lines>>>> = {
  azorius: {
    strike: [
      "A warrant has been signed. The bailiffs are lacing their boots.",
      "The court has run out of patience with somebody at this table.",
      "The arrest will be made in person, and it won't be gentle.",
    ],
    ruin: [
      "An inspector is on her way, and she has brought the long form.",
      "Not everything on this table has the correct permit.",
      "Somebody's property is about to be declared unlawful.",
    ],
    craft: [
      "New legislation is before the senate. It is very long.",
      "The quills are wet and the ink is expensive.",
      "The law will be passed the proper way: one paragraph at a time.",
    ],
    grow: [
      "The department is expanding. Naturally, there is a form for that.",
      "Order needs more hands, and more desks.",
      "Our numbers will rise. The budget has been approved.",
    ],
    grave: [
      "A file is about to be closed. Permanently.",
      "Every ruling costs somebody something.",
      "The archive has a drawer for the departed, and it is open.",
    ],
  },
  dimir: {
    strike: [
      "Someone here has already been followed home.",
      "You won't hear footsteps. That is rather the point.",
      "The knife is out. It's a question of whose back is turned.",
    ],
    ruin: [
      "Check your pockets. Check them again in a minute.",
      "Something at this table has a new owner. Its old owner hasn't noticed.",
      "By the end of this, someone will be missing a thing they were fond of.",
    ],
    craft: [
      "I know something. Soon I'll know something else.",
      "The cards on the table aren't the ones that matter.",
      "The plan is written down in my hand, and I'm about to follow it.",
    ],
    grow: [
      "There are more of us here than you have counted.",
      "The network has a new branch. You've probably met it.",
      "Our influence is about to grow, and quite openly for once.",
    ],
    grave: [
      "A name is about to be crossed off a list.",
      "Some secrets are buried. I have a shovel.",
      "The dead keep secrets well. We're about to need that.",
    ],
  },
  rakdos: {
    strike: [
      "The crowd wants blood, and the crowd always gets its money's worth.",
      "Front-row seats are free tonight. You may regret taking them.",
      "This Act has audience participation. The audience won't enjoy it.",
    ],
    ruin: [
      "Somebody's favourite toy is about to become a prop.",
      "We need something breakable. You all have such lovely things.",
      "Part of your set is about to be struck, and I do mean struck.",
    ],
    craft: [
      "There's a new number in the show. It hasn't been tested on anyone living.",
      "Dim the lights. Light the fuse. In whichever order.",
      "The trick is in what I play next, so do watch my hands.",
    ],
    grow: [
      "The troupe is hiring. The last lot are no longer available.",
      "Every show needs a bigger second half.",
      "The stage is about to get crowded.",
    ],
    grave: [
      "Not all of the cast will be back for the encore.",
      "Somebody has a very short part tonight.",
      "The trapdoor is open, and it is hungry.",
    ],
  },
  gruul: {
    strike: [
      "Me see face. Me have fist. Work it out.",
      "Somebody been looking at me funny. All of you, actually.",
      "Big hurt coming. Get behind something. It won't help.",
    ],
    ruin: [
      "You built nice thing. Shame.",
      "Too much stuff on table. Clan fix that.",
      "Something of yours go crunch.",
    ],
    craft: [
      "Shaman say magic words. Shaman not know what words do.",
      "Fire need feeding. So feed it.",
      "Big noise first. Watch what comes out of my hand.",
    ],
    grow: [
      "Clan hungry. Clan getting bigger.",
      "Ground shaking. That's just the family arriving.",
      "Us get stronger now. You stay same.",
    ],
    grave: [
      "Old gods want snack.",
      "Good fight always leave somebody on floor.",
      "Something not walking home tonight.",
    ],
  },
  selesnya: {
    strike: [
      "The Conclave would like to meet you. All of it. Now.",
      "The chorus is walking, and it is walking your way.",
      "We come in peace, at considerable speed.",
    ],
    ruin: [
      "A garden needs weeding now and then.",
      "One of you is holding on to something that troubles the grove.",
      "That thing of yours isn't in harmony. We shall help it leave.",
    ],
    craft: [
      "A new verse is being written.",
      "Hush. The next note is important.",
      "The song is in what we bring forth. Listen to each part.",
    ],
    grow: [
      "Spring is early this year.",
      "Room for one more? There is always room for one more.",
      "The roots have found water. Everything here is about to get larger.",
    ],
    grave: [
      "Leaves fall so that the tree may live.",
      "One voice in the choir is singing its last verse.",
      "The grove asks for an offering, and offerings don't come back.",
    ],
  },
  orzhov: {
    strike: [
      "Our collectors are outside. They were told not to knock.",
      "One of you is behind on your payments. You know which one.",
      "The payment will be taken in person, out of your own flesh.",
    ],
    ruin: [
      "We have reviewed your collateral.",
      "Something you thought was yours is listed in our ledger.",
      "A repossession has been approved.",
    ],
    craft: [
      "Paperwork, my friends. Mountains of glorious paperwork.",
      "It takes money to make money. Observe.",
      "The bill is itemised. You'll see each line as it's played.",
    ],
    grow: [
      "The Syndicate had an excellent quarter.",
      "Our assets are appreciating. We appreciate them too.",
      "The balance is about to rise, and it's our balance.",
    ],
    grave: [
      "Death does not cancel a debt. It opens a second account.",
      "Someone is about to make a very final payment.",
      "A sacrifice has been pledged. The church accepts it.",
    ],
  },
  izzet: {
    strike: [
      "Results are best observed from a distance. You don't have one.",
      "We need a volunteer. You needn't raise your hand.",
      "The experiment is ready for live subjects, and they're all sitting here.",
    ],
    ruin: [
      "That thing you own? We'd like to know what's inside it.",
      "Goggles on. Somebody's property is part of the apparatus.",
      "One of your components will be removed for study.",
    ],
    craft: [
      "Three parts genius, one part lightning, no parts safety.",
      "The boiler is singing. It isn't supposed to do that.",
      "The formula is in the casting. Do take notes.",
    ],
    grow: [
      "The apparatus needs more apparatus.",
      "Output is climbing past the red line. We've drawn a new line.",
      "The machine is about to get bigger while you watch.",
    ],
    grave: [
      "Our last assistant is no longer with us. Parts of them are.",
      "Every breakthrough leaves a scorch mark.",
      "Something will be used up in the process, and it won't be coming back.",
    ],
  },
  golgari: {
    strike: [
      "Something has crawled out of the drains, and it's hungry.",
      "The rot spreads one bite at a time.",
      "We're coming up for air, and we're coming up under you.",
    ],
    ruin: [
      "All your lovely things are only compost that hasn't happened yet.",
      "There's mould on something of yours. You should look into that.",
      "Something you own is about to break down.",
    ],
    craft: [
      "The brew is nearly ready. Don't breathe in.",
      "Old recipe. Older ingredients.",
      "It's all in what goes into the pot. Watch closely.",
    ],
    grow: [
      "Mushrooms, you know, double overnight.",
      "The farm has never looked healthier. Or smelled worse.",
      "Something is sprouting on our side of the table.",
    ],
    grave: [
      "The soil is soft tonight. It's ready for guests.",
      "Nothing stays buried down here. Nothing stays alive either.",
      "The harvest begins with a death. Most good things do.",
    ],
  },
  boros: {
    strike: [
      "Boots on. Blades up. Someone's evening is about to change.",
      "The trumpets are for your benefit. We already know we're coming.",
      "Somebody here is about to get hurt. That isn't a rumour, it's a courtesy.",
    ],
    ruin: [
      "Command has marked an objective on your side of the map.",
      "One of your positions is about to be cleared.",
      "The target isn't a person. It's something they own.",
    ],
    craft: [
      "Supplies first, glory second.",
      "The quartermaster is having a very busy day.",
      "The plan is in motion. Watch what we commit.",
    ],
    grow: [
      "Reinforcements have been sighted on the ridge.",
      "The Legion is recruiting, and it's going well.",
      "Our ranks are about to swell.",
    ],
    grave: [
      "Some of us won't see morning. We volunteered.",
      "There is a space on the memorial wall.",
      "This order has a price in blood, and it's been accepted.",
    ],
  },
  simic: {
    strike: [
      "The specimen has been fed. It would like dessert.",
      "It's perfectly tame. It has never met any of you, of course.",
      "Field trials begin now. You are the field.",
    ],
    ruin: [
      "We've found a flaw in one of your designs.",
      "That thing over there would be better with fewer legs. Or no legs.",
      "A sample will be taken from your side of the table.",
    ],
    craft: [
      "The next sequence is being entered. It's a long one.",
      "Stir gently. Add enzyme. Step back.",
      "The method matters. Record everything we introduce.",
    ],
    grow: [
      "It was this big yesterday. We've had to buy a larger tank.",
      "Evolution is slow. We are not.",
      "Growth is expected, and it will be visible to the naked eye.",
    ],
    grave: [
      "Not every sample survives. That's why we label them.",
      "Selection isn't always natural.",
      "One of the subjects is about to be recycled.",
    ],
  },
  gateless: {
    strike: [
      "Someone's paid me to knock on a door. Hard.",
      "Nothing personal. That's the best thing about working freelance.",
      "This job ends with somebody nursing a bruise.",
    ],
    ruin: [
      "Funny how things go missing around me.",
      "A client has taken an interest in something on this table.",
      "One of you owns a thing. You won't for long.",
    ],
    craft: [
      "Got a bag of tricks here. No labels on any of them.",
      "Quiet, please. I'm working.",
      "It's all in the kit. Watch what I pull out next.",
    ],
    grow: [
      "Told a few friends about this place. They're keen.",
      "We don't have a guild. We do have numbers.",
      "The neighbourhood is on the up, and this end of it especially.",
    ],
    grave: [
      "Somebody's taking the fall for this one.",
      "Not every job has a way out for everyone.",
      "There's a body in this story. There usually is.",
    ],
  },
};
