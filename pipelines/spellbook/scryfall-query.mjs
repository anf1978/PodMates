// A small evaluator for the part of Scryfall's search syntax that Commander Spellbook's fill-in pieces use
// ("keyword:persist t:creature", "t:artifact (mv=0 or m={X}) -m<{0}"), run against Scryfall's bulk card
// data. Scryfall's search API refuses repeated searches from shared CI machines, and the bulk file is
// already downloaded by the card-database rebuild, so the pieces are checked offline.
//
// Anything outside the supported subset throws `UnsupportedQuery`: that piece is reported and left out,
// never guessed. Supported: implicit AND, `or`, parentheses, `-` negation, `!"Exact Name"`, bare names,
// t/type, o/oracle (text or /regex/ with ~ for the card's name), kw/keyword, mv/cmc/manavalue, m/mana,
// c/color, id/identity, pow/power, tou/toughness, is:spell/permanent/dfc/tdfc/mdfc, f/format.

export class UnsupportedQuery extends Error {}

/**
 * @typedef {{ name: string, type_line?: string, oracle_text?: string, mana_cost?: string, power?: string,
 *   toughness?: string, colors?: string[] }} Face
 * @typedef {Face & { cmc?: number, keywords?: string[], color_identity?: string[], layout?: string,
 *   legalities?: Record<string, string>, card_faces?: Face[] }} Card
 * @typedef {(card: Card) => boolean} Test
 */

const COLORS = { w: "W", u: "U", b: "B", r: "R", g: "G" };
const COLOR_NAMES = {
  white: "w",
  blue: "u",
  black: "b",
  red: "r",
  green: "g",
  azorius: "wu",
  dimir: "ub",
  rakdos: "br",
  gruul: "rg",
  selesnya: "gw",
  orzhov: "wb",
  izzet: "ur",
  golgari: "bg",
  boros: "rw",
  simic: "gu",
  colorless: "c",
  c: "c",
  multicolor: "m",
  m: "m",
};

/** @param {string} query */
function tokenize(query) {
  /** @type {string[]} */
  const tokens = [];
  let i = 0;
  while (i < query.length) {
    const ch = query[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === "(" || ch === ")") {
      tokens.push(ch);
      i++;
      continue;
    }
    let j = i;
    let token = "";
    while (j < query.length && !/[\s()]/.test(query[j])) {
      if (query[j] === '"') {
        const end = query.indexOf('"', j + 1);
        if (end < 0) throw new UnsupportedQuery(`unclosed quote in ${query}`);
        token += query.slice(j, end + 1);
        j = end + 1;
      } else if (query[j] === "/" && /[:=]$/.test(token)) {
        let end = j + 1;
        while (end < query.length && query[end] !== "/") end += query[end] === "\\" ? 2 : 1;
        if (end >= query.length) throw new UnsupportedQuery(`unclosed regex in ${query}`);
        token += query.slice(j, end + 1);
        j = end + 1;
      } else {
        token += query[j];
        j++;
      }
    }
    tokens.push(token);
    i = j;
  }
  return tokens;
}

/** The card and each of its faces, as Scryfall matches text and types on any face. @param {Card} card */
function faces(card) {
  return card.card_faces && card.card_faces.length ? [card, ...card.card_faces] : [card];
}

/** @param {string} s */
const unquote = (s) => (s.startsWith('"') && s.endsWith('"') ? s.slice(1, -1) : s);

/** Scryfall's regex shorthands; any other backslash-letter escape is not supported. @param {string} src */
function regexFrom(src) {
  if (/\\s(pt|smr)/.test(src)) throw new UnsupportedQuery(`regex shorthand in /${src}/`);
  const translated = src
    .replace(/\\sm/g, "\\{[^}]+\\}")
    .replace(/\\sc/g, "\\{[WUBRG]\\}")
    .replace(/\\ss/g, "\\{[^}]+\\}");
  if (/\\(?![dDwWsSbB.^$*+?()[\]{}|/\\-])/.test(translated))
    throw new UnsupportedQuery(`regex escape in /${src}/`);
  try {
    return new RegExp(translated, "im");
  } catch {
    throw new UnsupportedQuery(`regex /${src}/`);
  }
}

/** @param {number} a @param {string} op @param {number} b */
function compare(a, op, b) {
  if (op === ":" || op === "=") return a === b;
  if (op === "!=") return a !== b;
  if (op === "<") return a < b;
  if (op === "<=") return a <= b;
  if (op === ">") return a > b;
  if (op === ">=") return a >= b;
  throw new UnsupportedQuery(`operator ${op}`);
}

/** A mana cost as symbol counts; generic mana under "#", an empty cost has no "$" marker. @param {string} cost */
function costCounts(cost) {
  /** @type {Record<string, number>} */
  const counts = {};
  if (!cost) return counts;
  counts.$ = 1;
  for (const [, sym] of cost.toUpperCase().matchAll(/\{([^}]+)\}/g)) {
    if (/^\d+$/.test(sym)) counts["#"] = (counts["#"] || 0) + Number(sym);
    else counts[sym] = (counts[sym] || 0) + 1;
  }
  return counts;
}

/** Multiset comparison of two costs, as Scryfall's m< m= m>= do. @param {string} a @param {string} op @param {string} b */
function compareCosts(a, op, b) {
  const x = costCounts(a);
  const y = costCounts(b);
  const keys = new Set([...Object.keys(x), ...Object.keys(y)]);
  let sub = true;
  let sup = true;
  for (const k of keys) {
    if ((x[k] || 0) > (y[k] || 0)) sub = false;
    if ((x[k] || 0) < (y[k] || 0)) sup = false;
  }
  const eq = sub && sup;
  if (op === "=") return eq;
  if (op === "!=") return !eq;
  if (op === ":" || op === ">=") return sup;
  if (op === ">") return sup && !eq;
  if (op === "<=") return sub;
  if (op === "<") return sub && !eq;
  throw new UnsupportedQuery(`operator ${op}`);
}

/** @param {string} value */
function colorSet(value) {
  const v = value.toLowerCase();
  const letters = COLOR_NAMES[v] ?? v;
  if (letters === "m") throw new UnsupportedQuery("multicolor");
  if (letters === "c") return new Set();
  if (![...letters].every((l) => l in COLORS)) throw new UnsupportedQuery(`colour ${value}`);
  return new Set([...letters].map((l) => COLORS[l]));
}

/** @param {string[]} have @param {string} op @param {Set<string>} want */
function compareColors(have, op, want) {
  const h = new Set(have);
  const sub = [...h].every((c) => want.has(c));
  const sup = [...want].every((c) => h.has(c));
  if (op === "=") return sub && sup;
  if (op === "!=") return !(sub && sup);
  if (op === ">=") return sup;
  if (op === ">") return sup && h.size > want.size;
  if (op === "<=") return sub;
  if (op === "<") return sub && h.size < want.size;
  // c:X with no letters means colorless; otherwise "at least these colours" (Scryfall's c: default).
  if (op === ":") return want.size === 0 ? h.size === 0 : sup;
  throw new UnsupportedQuery(`operator ${op}`);
}

/** @param {string | undefined} stat */
const statNumber = (stat) => (stat !== undefined && /^-?\d+$/.test(stat) ? Number(stat) : null);

/** @param {string} term @returns {Test} */
function termTest(term) {
  if (term.startsWith("!")) {
    const exact = unquote(term.slice(1)).toLowerCase();
    return (card) => faces(card).some((f) => f.name.toLowerCase() === exact);
  }
  const m = /^([a-z]+)(:|!=|<=|>=|=|<|>)(.+)$/i.exec(term);
  if (!m) {
    const part = unquote(term).toLowerCase();
    if (!part) throw new UnsupportedQuery("empty term");
    return (card) => card.name.toLowerCase().includes(part);
  }
  const [, rawKey, op, rawValue] = m;
  const key = rawKey.toLowerCase();
  const value = unquote(rawValue);
  const numeric = () => {
    if (!/^-?\d+(\.\d+)?$/.test(value)) throw new UnsupportedQuery(`number ${value}`);
    return Number(value);
  };
  switch (key) {
    case "t":
    case "type": {
      if (op !== ":" && op !== "=") throw new UnsupportedQuery(`type ${op}`);
      const part = value.toLowerCase();
      return (card) => faces(card).some((f) => (f.type_line || "").toLowerCase().includes(part));
    }
    case "o":
    case "oracle": {
      if (op !== ":" && op !== "=") throw new UnsupportedQuery(`oracle ${op}`);
      const regex = rawValue.startsWith("/") && rawValue.endsWith("/") && rawValue.length > 1;
      const re = regex ? regexFrom(rawValue.slice(1, -1)) : null;
      const part = value.toLowerCase();
      return (card) =>
        faces(card).some((f) => {
          const text = (f.oracle_text || "").split(f.name).join("~");
          return re ? re.test(text) : text.toLowerCase().includes(part);
        });
    }
    case "kw":
    case "keyword": {
      const kw = value.toLowerCase();
      return (card) => (card.keywords || []).some((k) => k.toLowerCase() === kw);
    }
    case "mv":
    case "cmc":
    case "manavalue": {
      const n = numeric();
      return (card) => compare(Number(card.cmc) || 0, op, n);
    }
    case "m":
    case "mana":
      if (!/^(\{[^}]+\})+$/.test(value)) throw new UnsupportedQuery(`mana ${value}`);
      return (card) =>
        faces(card).some((f) => f.mana_cost !== undefined && compareCosts(f.mana_cost, op, value));
    case "c":
    case "color": {
      const want = colorSet(value);
      return (card) => compareColors(card.colors || card.card_faces?.[0]?.colors || [], op, want);
    }
    case "id":
    case "identity": {
      const want = colorSet(value);
      // Scryfall's id: default is "within these colours".
      const idOp = op === ":" ? "<=" : op;
      return (card) => compareColors(card.color_identity || [], idOp, want);
    }
    case "pow":
    case "power":
    case "tou":
    case "toughness": {
      const n = numeric();
      const field = key.startsWith("p") ? "power" : "toughness";
      return (card) =>
        faces(card).some((f) => {
          const v = statNumber(f[field]);
          return v !== null && compare(v, op, n);
        });
    }
    case "is": {
      const v = value.toLowerCase();
      if (v === "spell")
        return (card) => !faces(card).every((f) => /\bLand\b/.test(f.type_line || ""));
      if (v === "permanent")
        return (card) =>
          /\b(Artifact|Creature|Enchantment|Land|Planeswalker|Battle)\b/.test(card.type_line || "");
      if (v === "dfc")
        return (card) =>
          ["transform", "modal_dfc", "meld", "reversible_card"].includes(card.layout || "");
      if (v === "tdfc") return (card) => card.layout === "transform";
      if (v === "mdfc") return (card) => card.layout === "modal_dfc";
      throw new UnsupportedQuery(`is:${value}`);
    }
    case "f":
    case "format":
    case "legal":
      return (card) => (card.legalities || {})[value.toLowerCase()] === "legal";
    default:
      throw new UnsupportedQuery(`${key}:`);
  }
}

/**
 * Compiles a Scryfall search into a test over bulk card objects.
 * @param {string} query
 * @returns {Test}
 */
export function compileQuery(query) {
  const tokens = tokenize(query);
  let pos = 0;
  /** @returns {Test} */
  const orExpr = () => {
    const parts = [andExpr()];
    while (tokens[pos] && tokens[pos].toLowerCase() === "or") {
      pos++;
      parts.push(andExpr());
    }
    return parts.length === 1 ? parts[0] : (card) => parts.some((p) => p(card));
  };
  /** @returns {Test} */
  const andExpr = () => {
    /** @type {Test[]} */
    const parts = [];
    while (pos < tokens.length && tokens[pos] !== ")" && tokens[pos].toLowerCase() !== "or") {
      if (tokens[pos].toLowerCase() === "and") {
        pos++;
        continue;
      }
      parts.push(unary());
    }
    if (!parts.length) throw new UnsupportedQuery(`empty group in ${query}`);
    return parts.length === 1 ? parts[0] : (card) => parts.every((p) => p(card));
  };
  /** @returns {Test} */
  const unary = () => {
    const token = tokens[pos];
    if (token === undefined) throw new UnsupportedQuery(`unexpected end of ${query}`);
    if (token.startsWith("-") && token.length > 1) {
      tokens[pos] = token.slice(1);
      const inner = unary();
      return (card) => !inner(card);
    }
    if (token === "-") {
      pos++;
      const inner = unary();
      return (card) => !inner(card);
    }
    if (token === "(") {
      pos++;
      const inner = orExpr();
      if (tokens[pos] !== ")") throw new UnsupportedQuery(`unbalanced parentheses in ${query}`);
      pos++;
      return inner;
    }
    pos++;
    return termTest(token);
  };
  const test = orExpr();
  if (pos !== tokens.length) throw new UnsupportedQuery(`unexpected ${tokens[pos]} in ${query}`);
  return test;
}
