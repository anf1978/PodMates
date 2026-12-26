// Matchup simulator (129): what a card's text does to the race, beyond its printed stats. Read one sentence at a
// time from Oracle text, with one fixed number for anything that depends on the board, so every deck is treated
// alike:
//   when it arrives - damage or life loss to the opponent, tokens, cards drawn, cards milled;
//   every turn      - the same four, plus +1/+1 counters, from anything that triggers or can be activated;
//   while in play   - pumps for the whole team, Equipment and Auras, extra combats;
//   once            - a team pump, extra turn or extra combat from an instant or sorcery; reanimation.
import type { CardRecord } from "../../cards/tuple.ts";
import { givesOwnExtraTurn, withoutReminders } from "../extra-turn-text.ts";
import type { CardTraits } from "../types.ts";

/** Numbers that need the board ("X", "equal to its power", "for each") count as this. */
const VARIABLE = 3;
/** A trigger never counts for more than this a turn, however large its number. */
const TURN_CAP = 5;

export interface Effects {
  /** Damage or life loss for the opponent. */
  damage: number;
  /** Creature tokens and their power. */
  tokens: number;
  tokenPower: number;
  tokenEvasive: boolean;
  draw: number;
  mill: number;
}

export interface CardPowers {
  arrive: Effects;
  /** From permanents only. */
  eachTurn: Effects;
  /** +1/+1 counters each turn, on itself or on every creature. */
  grow: number;
  teamGrow: number;
  /** Standing bonus to the owner's other creatures. */
  team: number;
  /** One-turn bonus to the whole team; "count" is the number of creatures. */
  surge: number | "count";
  surgeEvasive: boolean;
  /** Equipment and Auras: the bonus to the creature that carries them. */
  attach: {
    power: number;
    evasive: boolean;
    doubles: boolean;
    equip: number;
    aura: boolean;
  } | null;
  doubleStrike: boolean;
  /** Damage to players as poison counters, and extra poison from toxic. */
  infect: boolean;
  toxic: number;
  /** Can't be picked off by removal, or survives a wipe. */
  shielded: boolean;
  indestructible: boolean;
  /** Extra +1/+1 counters it arrives with; "x" spends the mana left over. */
  counters: number | "x";
  extraTurn: boolean;
  extraCombat: boolean;
  reanimates: boolean;
  /** Bonus to itself for each Aura or Equipment on it (Uril), and whether an Aura brings another (Light-Paws). */
  perAttachment: number;
  fetchesAura: boolean;
}

const noEffects = (): Effects => ({
  damage: 0,
  tokens: 0,
  tokenPower: 0,
  tokenEvasive: false,
  draw: 0,
  mill: 0,
});
export const NO_POWERS: CardPowers = {
  arrive: noEffects(),
  eachTurn: noEffects(),
  grow: 0,
  teamGrow: 0,
  team: 0,
  surge: 0,
  surgeEvasive: false,
  attach: null,
  doubleStrike: false,
  infect: false,
  toxic: 0,
  shielded: false,
  indestructible: false,
  counters: 0,
  extraTurn: false,
  extraCombat: false,
  reanimates: false,
  perAttachment: 0,
  fetchesAura: false,
};

const WORDS: Readonly<Record<string, number>> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  ten: 10,
  thirteen: 13,
};
function amount(word: string | undefined): number {
  if (!word) return VARIABLE;
  const n = Number(word);
  return Number.isFinite(n) ? n : (WORDS[word] ?? VARIABLE);
}

/** Happens again and again: a trigger, or an ability with a cost or a loyalty gain. */
const REPEATS = /\bwhenever\b|\bat the beginning of\b|^[^"]*\{[^}]+\}[^."]*:|^(?:\+\d+|0):/;
const ON_ARRIVAL = /\bwhen [^,]*\benters\b/;
const EVASIVE = /\b(?:flying|menace|trample|shadow|fear|intimidate|can't be blocked)\b/;

const LIFE_LOSS =
  /\b(?:each opponent|target opponent|target player|that player|each player|defending player)\b[^.]*? loses? (\w+) life/;
const FACE_DAMAGE =
  /\bdeals? (?:(\w+) damage|damage equal to [^.]*?|that much damage) (?:divided [^.]*? )?(?:to|among) [^.]*?(?:any (?:other )?target|each opponent|target (?:player|opponent)|that player|any number of targets|each player)/;
const TOKENS =
  /\bcreates? (\w+)[^.]*? (?:tapped )?(\d+|x)\/(?:\d+|x) ([^.]*?)creature tokens?([^.]*)/;
const DRAWS = /\b(?:you )?draws? (\w+) (?:additional )?cards?\b/;
const MILLS =
  /\b(?:each opponent|target (?:player|opponent)|that player|each player|defending player) mills? (half|\w+)/;
const COUNTERS = /\bputs? (\w+) \+1\/\+1 counters? on (each|[^.]*)/;
const TEAM = /\byou control (?:gain [^.:]*? and )?(?:each )?(?:get|have) \+(\d+|x)\/\+/;

function readEffects(sentence: string, into: Effects): void {
  const cap = (n: number) => Math.min(n, 20);
  const life = LIFE_LOSS.exec(sentence);
  const hit = FACE_DAMAGE.exec(sentence);
  if (life) into.damage += cap(amount(life[1]));
  else if (hit) into.damage += cap(amount(hit[1]));
  const made = TOKENS.exec(sentence);
  if (made && !/opponents? creates?|that player creates?/.test(sentence)) {
    into.tokens += Math.min(amount(made[1]), 6);
    into.tokenPower = Math.max(into.tokenPower, made[2] === "x" ? VARIABLE : Number(made[2]));
    into.tokenEvasive ||= EVASIVE.test(made[4] || "");
  }
  const drawn = DRAWS.exec(sentence);
  if (drawn && !/(?:opponent|that player|target player) draws/.test(sentence))
    into.draw += Math.min(amount(drawn[1]), 7);
  const milled = MILLS.exec(sentence);
  if (milled) into.mill += milled[1] === "half" ? 30 : amount(milled[1]);
}

export function readPowers(card: CardRecord, traits: CardTraits): CardPowers {
  const text = withoutReminders((card.o || "").toLowerCase());
  const type = (card.t || "").toLowerCase();
  const permanent = !/\b(?:instant|sorcery)\b/.test(type);
  const creature = type.includes("creature");
  const p: CardPowers = { ...NO_POWERS, arrive: noEffects(), eachTurn: noEffects() };
  const attaches =
    /\b(?:equipment|aura)\b/.test(type) && /\b(?:equipped|enchanted) creature\b/.test(text);
  const keywords = text
    .split("\n")
    .filter((l) => /^[\w ',{}—-]+$/.test(l) && !l.includes(" you ") && !/creatures? /.test(l))
    .join("\n");
  p.doubleStrike = creature && /\bdouble strike\b/.test(keywords);
  p.infect = creature && /\binfect\b/.test(keywords);
  p.toxic = creature ? Number(/\btoxic (\d+)/.exec(keywords)?.[1] ?? 0) : 0;
  p.shielded = creature && /\b(?:hexproof|shroud|ward)\b/.test(keywords);
  p.indestructible = creature && /\bindestructible\b/.test(keywords);
  p.reanimates =
    !traits.isLand && traits.reanimate && !!/graveyard[^.]*(?:onto|to) the battlefield/.exec(text);
  p.extraTurn = !permanent && givesOwnExtraTurn(text);
  p.extraCombat = /\badditional combat phase\b/.test(text);
  if (attaches)
    p.attach = { power: 0, evasive: false, doubles: false, equip: 0, aura: type.includes("aura") };

  // "If you do, draw a card" belongs to the trigger that opens its paragraph.
  let paragraph = -1;
  let arrival = false;
  let repeats = false;
  const parts = text
    .split("\n")
    .flatMap((l, i) => l.split(/[.•]/).map((part) => [i, part] as const));
  for (const [line, sentence] of parts) {
    if (line !== paragraph) arrival = repeats = false;
    paragraph = line;
    if (ON_ARRIVAL.test(sentence)) [arrival, repeats] = [true, false];
    else if (permanent && REPEATS.test(sentence)) [arrival, repeats] = [false, true];
    if (arrival || !permanent) readEffects(sentence, p.arrive);
    else if (repeats) readEffects(sentence, p.eachTurn);
    if (/\benters with (\w+) \+1\/\+1 counters?/.test(sentence)) {
      const n = /\benters with (\w+)/.exec(sentence)?.[1];
      p.counters = n === "x" ? "x" : amount(n);
    } else if (repeats) {
      const put = COUNTERS.exec(sentence);
      if (put && !/opponent/.test(put[2] || "")) {
        const n = Math.min(amount(put[1]), VARIABLE);
        if (put[2] === "each") p.teamGrow += n;
        else p.grow += n;
      }
    }
    const team = TEAM.exec(sentence);
    if (team && !attaches) {
      const n = team[1] === "x" ? VARIABLE : Number(team[1]);
      const temporary = /until end of turn/.test(text);
      if (!temporary) p.team += n;
      else if (!permanent || arrival) {
        p.surge = team[1] === "x" ? "count" : n;
        p.surgeEvasive = EVASIVE.test(sentence);
      } else if (/\bwhenever\b|\bat the beginning of\b/.test(sentence)) p.team += n;
    }
    if (p.attach && /\b(?:equipped|enchanted) creature\b/.test(sentence)) {
      const bonus = /gets \+(\d+|x)\/[+-]/.exec(sentence);
      if (bonus)
        p.attach.power += /for each/.test(sentence) ? VARIABLE : amount(bonus[1] as string);
      p.attach.evasive ||= EVASIVE.test(sentence);
      p.attach.doubles ||= /double strike/.test(sentence);
      if (/enchanted creature (?:gets -|can't|loses|doesn't)/.test(sentence)) p.attach = null;
    }
  }
  if (p.attach && !p.attach.aura) p.attach.equip = Number(/\bequip \{(\d+)\}/.exec(text)?.[1] ?? 0);
  if (p.attach && !p.attach.power && !p.attach.evasive && !p.attach.doubles) p.attach = null;
  p.eachTurn.damage = Math.min(p.eachTurn.damage, TURN_CAP);
  p.eachTurn.tokens = Math.min(p.eachTurn.tokens, 2);
  p.eachTurn.draw = Math.min(p.eachTurn.draw, 2);
  // Card draw the sentences above don't show ("exile the top card, you may play it").
  if (traits.draw && !p.arrive.draw && !p.eachTurn.draw) {
    if (permanent) p.eachTurn.draw = 1;
    else p.arrive.draw = 2;
  }
  return p;
}
