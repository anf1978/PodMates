// The deck taking shape in the form: once a commander or list is recognised, a strip above Chart
// Deck shows the commander's art and colours, a count to 100 and a small mana curve. Names are only
// looked up exactly here (no guessing at half-typed ones); charting does the full matching.

import { normalizeName, normalizeSplitName, type LookupIndexes } from "../../cards/lookup";
import { parseDecklist } from "../../cards/parse-decklist";
import type { CardRecord } from "../../cards/tuple";
import { guessCommander } from "../../engine/commanders";
import type { DeckEntry } from "../../engine/types";
import { isDbReady, lookupIndexes } from "../../services/card-data";
import { cachedArtist, fetchCardImageUrl } from "../../services/card-art";
import { on } from "../../services/events";
import { applyDeckColors, deckColors } from "../../ui/deck-colors";
import { html, nothing, render, styleMap } from "../../ui/html";
import { manaSymbol } from "../../ui/mana-symbol";

const DECK_SIZE = 100;
const WAIT_MS = 250;

export interface FormReading {
  commanders: CardRecord[];
  /** Where the commander came from: its own field, the list's Commander section, or a guess by colours. */
  source: "field" | "list" | "guess" | null;
  copies: number;
  lands: number;
  /** Nonland copies by mana value: 0 to 6, then 7 and up. */
  curve: number[];
}

type Find = (name: string) => CardRecord | undefined;

export const exactFinder =
  (indexes: LookupIndexes): Find =>
  (name) =>
    indexes.byExactName.get(normalizeName(name)) ??
    indexes.byExactName.get(normalizeSplitName(name)) ??
    indexes.byFrontFaceName.get(normalizeName(name));

function findCommanders(field: string, listed: readonly string[], find: Find): CardRecord[] {
  const typed = field.trim();
  const whole = typed ? find(typed) : undefined;
  const names = whole ? [typed] : typed ? typed.split(/\s*\/\s*/) : listed;
  return names.map(find).filter((card): card is CardRecord => Boolean(card));
}

export function readForm(list: string, commander: string, find: Find): FormReading {
  const parsed = parseDecklist(list);
  let commanders = findCommanders(commander, parsed.commanderNames, find);
  const named = commander.trim() ? "field" : parsed.commanderNames.length ? "list" : null;
  const listed: DeckEntry[] = [];
  const reading: FormReading = {
    commanders,
    source: named,
    copies: 0,
    lands: 0,
    curve: Array(8).fill(0),
  };
  const inList = new Set<CardRecord>();
  for (const { name, qty } of parsed.entries) {
    reading.copies += qty;
    const card = find(name);
    if (!card) continue;
    inList.add(card);
    listed.push({ qty, card });
    if (/land/i.test(card.t || "")) reading.lands += qty;
    else reading.curve[Math.min(7, Math.floor(card.m || 0))]! += qty;
  }
  if (!named) {
    const guess = guessCommander(listed).commanders;
    commanders = listed.filter((entry) => guess.includes(entry.card.n)).map((e) => e.card);
    if (commanders.length) Object.assign(reading, { commanders, source: "guess" });
  }
  // A list of the 99 alone still makes a full deck with its commander.
  if (parsed.entries.length)
    reading.copies += commanders.filter((card) => !inList.has(card)).length;
  return reading;
}

const value = (id: string) =>
  (document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null)?.value ?? "";

function template({ commanders, copies, lands, curve }: FormReading, art: string | null) {
  const names = commanders.map((c) => c.n).join(" / ");
  const colors = deckColors(commanders.map((c) => c.ci));
  const tallest = Math.max(1, ...curve);
  const state = copies === DECK_SIZE ? "full" : copies > DECK_SIZE ? "over" : "filling";
  const artist = commanders[0] && cachedArtist(commanders[0].n);
  return html`<div class="dp">
    <div class="dp-art">${art ? html`<img src=${art} alt="" />` : nothing}</div>
    <div class="dp-main">
      ${
        names
          ? html`<div class="dp-name">
              <span class="dp-pips" aria-hidden="true">${colors.map((c) => manaSymbol(c, 18))}</span
              ><strong translate="no">${names}</strong>
            </div>`
          : html`<div class="dp-name"><strong>Your deck</strong></div>`
      }
      <div class=${`dp-count dp-${state}`}>
        <span class="dp-bar" aria-hidden="true"
          ><i style=${styleMap({ width: `${Math.min(100, copies)}%` })}></i
        ></span>
        <span>${`${copies} / ${DECK_SIZE} cards`}</span>
      </div>
      ${lands ? html`<div class="dp-lands">${`${lands} lands`}</div>` : nothing}
      ${art && artist ? html`<div class="dp-credit">${`Art by ${artist}`}</div>` : nothing}
    </div>
    <div class="dp-curve" aria-hidden="true">
      ${curve.map(
        (n, i) =>
          html`<span
            ><i style=${styleMap({ height: `${Math.round((n / tallest) * 44)}px` })}></i
            >${i === 7 ? "7+" : i}</span
          >`,
      )}
    </div>
  </div>`;
}

/** Keeps the strip in step with the form; returns a redraw for when the card data arrives. */
export function mountPreview(onReading: (reading: FormReading) => void): () => void {
  const area = document.getElementById("deckPreview");
  if (!area) return () => {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  let run = 0;
  let art: { name: string; url: string | null } = { name: "", url: null };

  const draw = (): void => {
    if (!isDbReady()) return;
    const now = ++run;
    const reading = readForm(
      value("decklistInput"),
      value("commanderInput"),
      exactFinder(lookupIndexes()),
    );
    onReading(reading);
    area.hidden = !reading.commanders.length && !reading.copies;
    if (area.hidden) return;
    applyDeckColors(area, deckColors(reading.commanders.map((c) => c.ci)));
    const name = reading.commanders[0]?.n ?? "";
    render(template(reading, art.name === name ? art.url : null), area);
    if (!name || art.name === name) return;
    void fetchCardImageUrl(name, "art_crop").then((url) => {
      art = { name, url };
      if (now === run) render(template(reading, url), area);
    });
  };
  const later = (): void => {
    clearTimeout(timer);
    timer = setTimeout(draw, WAIT_MS);
  };
  for (const id of ["decklistInput", "commanderInput", "deckNameInput"])
    document.getElementById(id)?.addEventListener("input", later);
  on("form:filled", later);
  on("chart:commanders", later);
  return later;
}
