// Finds the second commander of a list that names only one (125). Four precons in Try a Deck, and lists people
// paste, name "Frodo, Adventurous Hobbit" and leave Sam in the 99; every card in Sam's colour then read as
// uncastable. The pair is completed only when the deck itself proves it: the list holds cards outside the named
// commander's colours, and a card in it that may legally partner with that commander brings every one of them in.
import type { CardRecord } from "../cards/tuple.ts";
import { withoutReminders } from "./extra-turn-text.ts";
import type { DeckEntry } from "./types.ts";

const typeOf = (c: CardRecord) => (c.t || "").toLowerCase();
const lines = (c: CardRecord) =>
  withoutReminders((c.o || "").toLowerCase())
    .split("\n")
    .map((line) => line.trim());

/** What a card's text lets it pair with: "partner", "partner—survivors", "friends forever"… */
const pairKeywords = (c: CardRecord) =>
  lines(c)
    .flatMap((line) => line.split(/,\s*/))
    .filter((part) => /^(partner(\s*—.*)?|friends forever)$/.test(part));

function mayPair(a: CardRecord, b: CardRecord): boolean {
  const partnersWith = (x: CardRecord, y: CardRecord) =>
    lines(x).some((line) => line === `partner with ${y.n.toLowerCase()}`);
  if (partnersWith(a, b) || partnersWith(b, a)) return true;
  const chooses = (x: CardRecord, y: CardRecord) =>
    lines(x).includes("choose a background") && typeOf(y).includes("background");
  if (chooses(a, b) || chooses(b, a)) return true;
  const companion = (x: CardRecord, y: CardRecord) =>
    lines(x).includes("doctor's companion") && typeOf(y).includes("time lord doctor");
  if (companion(a, b) || companion(b, a)) return true;
  const mine = pairKeywords(a);
  return pairKeywords(b).some((keyword) => mine.includes(keyword));
}

/** `names` with its missing partner added when the deck proves there is one; otherwise `names` unchanged.
 * Several candidates (a Doctor's many companions) count only when the list opens with the pair, the way
 * deck sites and precon lists put commanders first. */
export function completeCommanderPair(
  names: string[],
  matched: readonly DeckEntry[] | null | undefined,
): string[] {
  if (names.length !== 1 || !matched) return names;
  const at = matched.findIndex((m) => m.card.n === names[0]);
  const commander = matched[at]?.card;
  if (!commander) return names;
  const covers = (identity: string) =>
    matched.every((m) => [...(m.card.ci || "")].every((colour) => identity.includes(colour)));
  const own = commander.ci || "";
  if (covers(own)) return names;
  const candidates = matched.filter(
    (m) =>
      m.card !== commander &&
      m.qty === 1 &&
      !m.card.b &&
      typeOf(m.card).includes("legendary") &&
      mayPair(commander, m.card) &&
      covers(own + (m.card.ci || "")),
  );
  const next = at === 0 ? matched[1] : undefined;
  const pick =
    candidates.length === 1 ? candidates[0] : candidates.find((candidate) => candidate === next);
  return pick ? [commander.n, pick.card.n] : names;
}
