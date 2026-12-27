// War of the Guilds: how each guild celebrates a win. `{player}` and `{commander}` are filled in. Rakdos has its
// full five; the other guilds have one each until theirs are written.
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
  azorius: endings([
    "Case Closed",
    "The gavel falls once. {player} reads the verdict in full, including the appendices. By the third hour, the losing guilds are begging for the sentence to begin.",
  ]),
  dimir: endings([
    "No Record of This Game",
    "Everyone at the table remembers losing. Nobody can quite remember to whom. {player} is already putting on a coat, and {commander} was never here.",
  ]),
  gruul: endings([
    "City All Gone",
    "There was a table. There was a room around it. {commander} stands in the open air, breathing hard, looking for something else to hit. {player} very proud.",
  ]),
  selesnya: endings([
    "One Voice",
    "The roots close gently over the table. One by one the other guilds stop struggling and begin to hum. {player} knows the harmony. By morning, so does everyone.",
  ]),
  orzhov: endings([
    "Account Settled",
    "{player} closes the ledger. Every soul at this table is now a Syndicate asset, payable on demand and depreciating slowly. {commander} would like a word about your grandchildren.",
  ]),
  izzet: endings([
    "Results Confirmed",
    "The smoke clears. So does most of the district. In the middle of the crater, {player} is writing very quickly, and {commander} is asking if they can do it again, but larger.",
  ]),
  golgari: endings([
    "The Rot Farms Thank You",
    "It is quiet now, and damp. Small pale mushrooms push up between the other players' cards. {player} moves among them with a basket. It will be a good year.",
  ]),
  boros: endings([
    "Banners over the City",
    "Dawn breaks on cue. {commander} plants the standard in the middle of the table, and the whole Legion roars {player}'s name. There will be a parade. There is always a parade.",
  ]),
  simic: endings([
    "The Next Stage",
    "The other guilds were a promising first draft. {player} makes a note, seals the jars and turns to {commander}, who has grown a new pair of eyes to watch the celebrations with.",
  ]),
  gateless: endings([
    "Nobody's Guild",
    "Ten guilds went to war over the city. {player}, who owed nothing to any of them, picked up what was left, locked the door and changed the sign. {commander} kept the keys.",
  ]),
};
