// One plan, one line (092). Curated and Spellbook lines that are the same combo with different
// pieces (Sensei's Divining Top + a cast-from-the-top card + a cost reducer) are folded into the
// strongest of them: each of the weaker line's pieces is already an alternative in a matching
// slot, so the deck gets one line listing every option instead of one line per variant.
// 095: a line that keeps all but one of the stronger line's own pieces is folded too, its other card
// becoming an alternative in the swapped slot (Kiki-Jiki + Pestermite, Kiki-Jiki + Deceiver Exarch),
// as 088 already did between Spellbook lines.
import { comboKind } from "./combo-outcomes.ts";
import { describeCombo } from "./combos.ts";
import type { DeckAnalysis } from "./analyze-tallies.ts";
import type { ComboDetail } from "./types.ts";

const slotsOf = (d: ComboDetail): string[][] => d.cards.map((slot) => slot.split(" / "));

/** For each slot of `line`, the index of a distinct `host` slot that shares a card with it, or null
 * when the slots cannot all be paired. */
export function alignSlots(host: string[][], line: string[][]): number[] | null {
  if (host.length !== line.length) return null;
  const used = new Array<boolean>(host.length).fill(false);
  const out: number[] = [];
  const place = (i: number): boolean => {
    if (i === line.length) return true;
    for (let h = 0; h < host.length; h++) {
      if (used[h] || !line[i]!.some((n) => host[h]!.includes(n))) continue;
      used[h] = true;
      out[i] = h;
      if (place(i + 1)) return true;
      used[h] = false;
    }
    return false;
  };
  return place(0) ? out : null;
}

/** Where `line` folds into `host`: for each of `line`'s slots, the host slot it joins. Either every
 * slot shares a card with a distinct host slot (092), or `line` keeps all but one of the host's own
 * pieces (`matchedNames`) and its other card joins the slot of the piece it replaces (095). */
export function foldMap(host: ComboDetail, line: ComboDetail): number[] | null {
  const hostSlots = slotsOf(host);
  const lineSlots = slotsOf(line);
  const full = alignSlots(hostSlots, lineSlots);
  if (full) return full;
  if (line.matchedNames.length !== host.matchedNames.length) return null;
  const kept = host.matchedNames.filter((n) => line.matchedNames.includes(n));
  if (kept.length !== host.matchedNames.length - 1) return null;
  const replaced = host.matchedNames.find((n) => !line.matchedNames.includes(n))!;
  const slotOf = (n: string, slots: string[][]) => slots.findIndex((slot) => slot.includes(n));
  const map = lineSlots.map((slot) => {
    const piece = line.matchedNames.find((n) => slot.includes(n));
    if (piece === undefined) return -1;
    return kept.includes(piece) ? slotOf(piece, hostSlots) : slotOf(replaced, hostSlots);
  });
  return map.every((h) => h >= 0) && new Set(map).size === map.length ? map : null;
}

/** The weight a line's reliability bonuses are scaled by (see analyze-combos.ts). */
function weightOf(d: ComboDetail): number {
  if (d.source !== "spellbook") return 1;
  return (d.comboClass === "win" ? 1 : 0.5) * (d.pieceCount >= 4 ? 0.85 : 1);
}

const redundancyBonus = (redundancy: number): number => Math.min(redundancy * 0.15, 0.3);

/** Folds every detected line into an earlier (stronger) line of the same plan. */
export function foldSamePlanLines(agg: DeckAnalysis, commanders: readonly string[]): void {
  const details = agg.detectedComboDetails;
  for (let i = 1; i < details.length; i++) {
    const line = details[i]!;
    const kind = comboKind(line.outcome);
    const hostIndex = details.findIndex(
      (d, j) =>
        j < i &&
        d.pieceCount === line.pieceCount &&
        d.winsAlone === line.winsAlone &&
        comboKind(d.outcome) === kind &&
        foldMap(d, line) !== null,
    );
    if (hostIndex < 0) continue;
    const host = details[hostIndex]!;
    const slots = slotsOf(host);
    const map = foldMap(host, line)!;
    slotsOf(line).forEach((slot, k) => {
      const target = slots[map[k]!]!;
      for (const n of slot) if (!target.includes(n)) target.push(n);
    });
    const merged = slots.map((slot) => [slot[0]!, ...slot.slice(1).sort()]);
    const redundancy = merged.reduce((sum, slot) => sum + slot.length - 1, 0);
    const commanderPiece = merged.some((slot) => slot.some((n) => commanders.includes(n)));
    const weight = weightOf(host);
    host.reliability +=
      (redundancyBonus(redundancy) - redundancyBonus(host.redundancy)) * weight +
      (commanderPiece && !host.commanderPiece ? 0.5 : 0);
    host.redundancy = redundancy;
    host.commanderPiece = commanderPiece;
    host.cards = merged.map((slot) => slot.join(" / "));
    agg.detectedCombos[hostIndex] = describeCombo({
      s: merged,
      o: host.outcome,
      t: host.infinite ? "infinite_combo" : "combo",
    });
    details.splice(i, 1);
    agg.detectedCombos.splice(i, 1);
    i = 0; // a wider host may now absorb an earlier line too
  }
}
