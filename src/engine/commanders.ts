import type { CardRecord } from "../cards/tuple.ts";
import type { EngineContext } from "./context.ts";
import { completeCommanderPair } from "./partner-pair.ts";
import type { DeckEntry } from "./types.ts";

// ---- Commander names: reading what a person typed --------------------------
// A two-faced commander is ONE card named "Front // Back". The Commander box
// used to split on every slash, so "Front // Back" became two commanders and
// raised a false "this pairing likely isn't legal" warning. It also meant a
// commander typed as just the front face, or in lower case, never matched its
// card, so later checks (color identity, the Centrality panel) quietly skipped it.
// These two functions are the single place that turns text into commander cards.
export function resolveCommanderName(
  ctx: EngineContext,
  name: unknown,
  matchedCards?: readonly DeckEntry[] | null,
): CardRecord | null {
  const norm = (s: unknown) =>
    String(s || "")
      .toLowerCase()
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/\s+/g, " ")
      .trim();
  const want = norm(name).replace(/\s*\/{1,2}\s*/g, " // "); // "A / B", "A/B" and "A // B" all read as the two-faced name "A // B"
  if (!want) return null;
  const pools = [(matchedCards || []).map((m) => m.card), ctx.cards];
  for (const pool of pools) {
    for (const c of pool) if (norm(c.n) === want) return c;
    for (const c of pool) if (norm(c.n).startsWith(want + " // ")) return c; // front face only
  }
  return null;
}

// "Tymna the Weaver / Kraum, Ludevic's Opus" -> two commanders.
// "Esika, God of the Tree // The Prismatic Bridge" or just "Esika, God of the Tree" -> one.
// One name whose partner is in the list, proved by the deck's colours -> two (partner-pair.ts).
export function parseCommanderField(
  ctx: EngineContext,
  raw: unknown,
  matchedCards?: readonly DeckEntry[] | null,
): string[] {
  const text = String(raw == null ? "" : raw).trim();
  if (!text) return [];
  const whole = resolveCommanderName(ctx, text, matchedCards);
  if (whole) return completeCommanderPair([whole.n], matchedCards); // one card, however it was typed
  const SENT = "\u0001";
  const parts = text
    .replace(/\s*\/\/\s*/g, SENT)
    .split(/\s*\/\s*|\s+&\s+/)
    .map((x) => x.split(SENT).join(" // ").trim())
    .filter(Boolean);
  const names = parts.map((x) => {
    const c = resolveCommanderName(ctx, x, matchedCards);
    return c ? c.n : x;
  });
  return names.filter((n, i) => names.indexOf(n) === i);
}

const PARTNER_RE =
  /\bpartner\b|\bfriends forever\b|\bchoose a background\b|\bdoctor's companion\b/i;

/** The commander(s) of a pasted list: the names from its Commander: section when it has one,
 * otherwise a best guess (guessCommander). */
export function detectCommander(
  matched: readonly (DeckEntry & { originalName?: string })[],
  commanderNamesFromParse?: readonly string[] | null,
): string[] {
  // Prefer explicit Commander: section names
  if (commanderNamesFromParse && commanderNamesFromParse.length) {
    const found: string[] = [];
    for (const cn of commanderNamesFromParse) {
      const m = matched.find(
        (x) =>
          x.card.n.toLowerCase() === cn.toLowerCase() ||
          x.card.n.toLowerCase().startsWith(cn.toLowerCase() + " //") ||
          (x.originalName && x.originalName.toLowerCase() === cn.toLowerCase()),
      );
      if (m) found.push(m.card.n);
      else found.push(cn); // keep typed name even if not in DB
    }
    if (found.length) return completeCommanderPair([...new Set(found)], matched);
  }
  return guessCommander(matched).commanders;
}

export interface CommanderGuess {
  commanders: string[];
  /** Other legends that fit the deck's colours just as well, in list order. */
  others: string[];
}

/** The best guess for a list that names no commander: the single-copy legendary creature (or planeswalker that may
 * lead a deck) whose colours leave the fewest cards out, the first in the list when several do equally well. */
export function guessCommander(matched: readonly DeckEntry[]): CommanderGuess {
  const legends = matched.filter((m) => {
    const type = (m.card.t || "").toLowerCase();
    return m.qty === 1 && type.includes("legendary") && /creature|planeswalker/.test(type);
  });
  const mayLead = legends.filter(
    (m) => /creature/i.test(m.card.t || "") || /can be your commander/i.test(m.card.o || ""),
  );
  const pool = mayLead.length ? mayLead : legends;
  const leftOut = (identity: string): number =>
    matched.reduce(
      (sum, m) => sum + ([...(m.card.ci || "")].every((c) => identity.includes(c)) ? 0 : m.qty),
      0,
    );
  // Sorting is stable, so equals keep the list's order.
  const ranked = pool
    .map((m) => ({ card: m.card, out: leftOut(m.card.ci || "") }))
    .sort((a, b) => a.out - b.out);
  const best = ranked[0];
  if (!best) return { commanders: [], others: [] };

  // Two legends lead together only with partner-enabling text, and only if the deck needs both colours
  // (or its best single commander is itself a partner).
  const partners = pool.map((m) => m.card).filter((card) => PARTNER_RE.test(card.o || ""));
  let pair: { names: string[]; out: number } | null = null;
  partners.forEach((a, i) => {
    for (const b of partners.slice(i + 1)) {
      const out = leftOut((a.ci || "") + (b.ci || ""));
      if (!pair || out < pair.out) pair = { names: [a.n, b.n], out };
    }
  });
  const chosen = pair as { names: string[]; out: number } | null;
  const together =
    chosen && (chosen.out < best.out || (chosen.out === best.out && partners.includes(best.card)));
  const commanders = together ? chosen.names : completeCommanderPair([best.card.n], matched);
  const out = together ? chosen.out : best.out;
  return {
    commanders,
    others: ranked
      .filter((r) => r.out <= out && !commanders.includes(r.card.n))
      .map((r) => r.card.n),
  };
}
