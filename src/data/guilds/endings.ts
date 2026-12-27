// War of the Guilds: how each guild celebrates a win. `{player}` and `{commander}` are filled in. Five for each guild.
import type { GuildId } from "./guilds";

export interface Ending {
  title: string;
  text: string;
}

const endings = (...list: readonly (readonly [title: string, text: string])[]): Ending[] =>
  list.map(([title, text]) => ({ title, text }));

export const ENDINGS: Readonly<Record<GuildId, readonly Ending[]>> = {
  rakdos: endings(
    [
      "The House Is on Its Feet",
      "The lights go out. One spotlight finds {player}, standing on what's left of the table. From the pit below, the Defiler begins to clap. Nobody else is able to.",
    ],
    [
      "No Refunds",
      "The tent is on fire, the band is still playing, and {commander} is signing autographs in a colour that isn't ink. The reviews are in. The reviewers are not coming out.",
    ],
    [
      "One Night Only",
      "They'll say it was the greatest show the city ever saw. They'll have to take {player}'s word for it, because {player} is the only one who left through the front door.",
    ],
    [
      "The Demon Laughs",
      "Deep under the city, something enormous wakes, sees what {commander} has done, and laughs until the streets crack. It is the highest praise the Cult has. Several districts are lost to it.",
    ],
    [
      "Death of the Author",
      "The other guilds wrote their own endings tonight: noble, clever, inevitable. {player} read all of them aloud in funny voices, and then lit them one by one.",
    ],
  ),
  azorius: endings(
    [
      "Case Closed",
      "The gavel falls once. {player} reads the verdict in full, including the appendices. By the third hour, the losing guilds are begging for the sentence to begin.",
    ],
    [
      "Order Is Restored",
      "Every permanent on the table is squared to the edge of its mat. The dice are sorted by colour. {player} surveys the silence and, for the first time in years, smiles. It is a small smile. It is within regulations.",
    ],
    [
      "Filed in Triplicate",
      "{commander} stamps the last form. War: concluded. Winner: {player}. Reason: superior paperwork. The other guilds may appeal in nine to twelve years, provided they bring the correct envelope.",
    ],
    [
      "The Law Won",
      "They fought the law. {player} would like it noted that the law was sitting two seats away the whole time, taking minutes, and that it has rather a lot of questions about turn four.",
    ],
    [
      "A Quiet Sky",
      "The patrols come home in perfect formation. Below them the city keeps to the left, speaks softly and queues. {commander} circles once more, just to be certain, and lands exactly on time.",
    ],
  ),
  dimir: endings(
    [
      "No Record of This Game",
      "Everyone at the table remembers losing. Nobody can quite remember to whom. {player} is already putting on a coat, and {commander} was never here.",
    ],
    [
      "You Were Never Playing",
      "Check your deck. Check your hand. Check the name on your playmat. {player} thanks you for eleven years of loyal service, and asks you to forget this conversation in three, two...",
    ],
    [
      "The Last to Leave",
      "One by one the lamps go out. When they come back on, the trophies are gone, the scores are blank, and there is one more empty chair than there were players. {commander} sends regards.",
    ],
    [
      "A Letter Arrives",
      "It is in your own handwriting. It says that {player} has won, that you agreed to this, and that you should burn it now. You can already smell the smoke.",
    ],
    [
      "Everybody's Secret",
      "{player} knows what is in your hand. {player} knows what is in your freezer. {commander} knows what you said about the others on the drive here. The city will be run very smoothly from now on.",
    ],
  ),
  gruul: endings(
    [
      "City All Gone",
      "There was a table. There was a room around it. {commander} stands in the open air, breathing hard, looking for something else to hit. {player} very proud.",
    ],
    [
      "Best Pile",
      "The clans build a mountain out of everything that was left standing. {player} sits on top. {commander} sits on {player}. It is agreed that this is the best pile there has ever been.",
    ],
    [
      "Boar Goes Free",
      "The old boar god wakes up, looks at the ruins, and finds nothing left to be angry about. {commander} gives him a pat. He goes back to sleep. {player} is crying, but in a tough way.",
    ],
    [
      "What Was a Library",
      "Someone asks {player} for a speech. {player} throws the lectern through a wall, then the wall through another wall. Historians call it the clearest address ever given in the city.",
    ],
    [
      "Grass Comes Back",
      "A week later there are weeds in the courthouse. A month later, deer. {commander} sleeps in the middle of the highway with a full belly, and {player} has never once been asked for a form.",
    ],
  ),
  selesnya: endings(
    [
      "One Voice",
      "The roots close gently over the table. One by one the other guilds stop struggling and begin to hum. {player} knows the harmony. By morning, so does everyone.",
    ],
    [
      "Room for One More",
      "The table is longer now. There are flowers on it. The players who lost are passing the bread, and none of them can remember why they were cross. {player} pulls up another chair, and looks at you.",
    ],
    [
      "The Tree in the Middle",
      "Where the war was, there is a tree. Children climb it. {commander} is somewhere near the top, and if you put your ear to the bark, you can hear {player} saying your name, kindly.",
    ],
    [
      "Everybody Sing",
      "It starts with {player}, humming. Then the tokens. Then the dice. By the last verse even the card sleeves are in harmony, and {commander} is conducting with a small green branch.",
    ],
    [
      "The Long Embrace",
      "Nobody was defeated. That is what the Conclave wants you to understand. You were hugged, by {commander}, and by several hundred of their friends, until you agreed.",
    ],
  ),
  orzhov: endings(
    [
      "Account Settled",
      "{player} closes the ledger. Every soul at this table is now a Syndicate asset, payable on demand and depreciating slowly. {commander} would like a word about your grandchildren.",
    ],
    [
      "Paid in Full",
      "The bells ring once for each player who lost. {player} counts them, writes the number down and charges for the bells. {commander} holds out a small silver plate, and waits.",
    ],
    [
      "Everlasting Contract",
      "Clause forty: the loser serves. Clause forty-one: death is not an exit. {player} blots the ink with great tenderness. You start on Monday. All of the Mondays.",
    ],
    [
      "A Beautiful Service",
      "There are lilies. There is an organ. {commander} says a few warm words about each of the fallen guilds, reads out what they owed, and passes round the card machine.",
    ],
    [
      "The House Always",
      '{player} never raised a voice. {player} never had to. When the dust settles, the Syndicate owns the table, the chairs, the room, the dust, and a controlling interest in the word "settles".',
    ],
  ),
  izzet: endings(
    [
      "Results Confirmed",
      "The smoke clears. So does most of the district. In the middle of the crater, {player} is writing very quickly, and {commander} is asking if they can do it again, but larger.",
    ],
    [
      "It Worked",
      "There is a long silence in the laboratory. It worked. It has never worked before. {player} has no idea what happens next. {commander} suggests doing it again without the safety rail.",
    ],
    [
      "Statistically Insignificant",
      "Of all the guilds that entered the experiment, one remains. {player} would like to stress that this is a very small sample, and has put {commander} down for forty more runs.",
    ],
    [
      "The Dragon Is Impressed",
      "A vast shadow crosses the crater. The great dragon inspects {player}'s notes, corrects a decimal point, and says it would have done the same. {commander} faints from joy.",
    ],
    [
      "Do Not Touch",
      "The sign said not to touch it. {player} touched it. There is now a second moon, the other guilds are on it, and {commander} is asking everyone to stand back, because it's still charging.",
    ],
  ),
  golgari: endings(
    [
      "The Rot Farms Thank You",
      "It is quiet now, and damp. Small pale mushrooms push up between the other players' cards. {player} moves among them with a basket. It will be a good year.",
    ],
    [
      "A Slow Applause",
      "It sounds like clapping, a long way down. It is the drip of water on a thousand shelves of bone. {commander} takes a bow. {player} is already planting the losers in neat rows.",
    ],
    [
      "Next Year's Soil",
      "All wars end the same way: underneath. {player} turns over the last spadeful and pats it flat. In spring {commander} will walk here again, and it will be greener than anyone remembers.",
    ],
    [
      "They Got Better",
      "The good news is that every creature that died tonight is back on its feet. The bad news is who they are working for. {commander} waves. Several hundred hands wave back, some of them attached.",
    ],
    [
      "Under New Management",
      "The lights of the city still burn. The people still go to market. They are a little paler now, a little mossy at the edges, and they all say good evening to {player} in the same voice.",
    ],
  ),
  boros: endings(
    [
      "Banners over the City",
      "Dawn breaks on cue. {commander} plants the standard in the middle of the table, and the whole Legion roars {player}'s name. There will be a parade. There is always a parade.",
    ],
    [
      "The Longest Day",
      "They said it couldn't be won in an afternoon. {player} looked at the sun, looked at {commander}, and told the sun to wait. It is still up there. It wouldn't dare.",
    ],
    [
      "At Ease",
      "The last sword goes back in its sheath. {player} walks the line and thanks every soldier by name, including the tokens. {commander} salutes, and doesn't mention the tears.",
    ],
    [
      "Wings over the Square",
      "The angels come down at noon. They lift {player} up above the rooftops so that the whole city can see who kept the promise. {commander} holds the ladder, just in case.",
    ],
    [
      "Guilty, All of Them",
      "The Legion arrests the losing guilds for losing, for the noise, and for the state of this table. {commander} reads out the charges at a run. {player} is already on the way to the next one.",
    ],
  ),
  simic: endings(
    [
      "The Next Stage",
      "The other guilds were a promising first draft. {player} makes a note, seals the jars and turns to {commander}, who has grown a new pair of eyes to watch the celebrations with.",
    ],
    [
      "Subject Exceeds Expectations",
      "{player} looks in the mirror. There is a faint new shimmer about the gills. {commander} takes a measurement, then a photograph, then a step back. The next war will be so much shorter.",
    ],
    [
      "The Tide Came In",
      "The water rises gently through the city, warm and full of small bright things. The other guilds discover they can breathe it. {player} discovers they are grateful. {commander} wrote that part in.",
    ],
    [
      "Survival of the Obvious",
      "Nature selects. Nature had a list. {commander} may have edited the list. In any case the results are published, peer reviewed by a very large crab, and final.",
    ],
    [
      "Please Don't Tap the Glass",
      "The losing guilds have been given a lovely tank, with plants and a little castle. {player} feeds them at six. {commander} has noticed that the green one is learning to open the lid.",
    ],
  ),
  gateless: endings(
    [
      "Nobody's Guild",
      "Ten guilds went to war over the city. {player}, who owed nothing to any of them, picked up what was left, locked the door and changed the sign. {commander} kept the keys.",
    ],
    [
      "Off the Books",
      "There is no statue. There is no parade. There is a back room, a good fire, and {player} dealing a new hand to {commander} while ten guildmasters wash the glasses.",
    ],
    [
      "The Gates Come Down",
      "They carry the great gates off for scrap, one at a time, whistling. By morning you can walk from one end of the city to the other and nobody asks {player} who they're with.",
    ],
    [
      "Just Passing Through",
      "{player} leaves the keys of the city on the table, next to the bill. {commander} is already a shape on the road. By the time anyone thinks to say thank you, it's raining, and they're gone.",
    ],
    [
      "Eleventh Guild",
      "They keep asking {player} what it's called. It isn't called anything. It has no colours, no oath and no dues. By the end of the week everyone in the city has joined, and {commander} is furious.",
    ],
  ),
};
