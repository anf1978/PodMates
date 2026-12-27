// The title card at the top of Deck Profile: the commander's art (which fades out behind the radar),
// the deck's name and colours, its bracket, win condition and Spark, and jumps to the chapters.

import type { BracketResult } from "../../../engine/brackets.ts";
import type { WinCondition } from "../../../engine/types.ts";
import { cachedArtist, fetchCardImageUrl } from "../../../services/card-art.ts";
import { cardNameLinkHtml } from "../../../ui/card-name.ts";
import { html, nothing, render, trustedHtml } from "../../../ui/html.ts";
import type { TemplateResult } from "../../../ui/html.ts";
import { manaSymbol } from "../../../ui/mana-symbol.ts";

export interface DeckStory {
  deckName: string;
  commanders: string[];
  colors: string[];
  bracket: BracketResult;
  winCon: WinCondition | undefined;
  spark: number;
}

export const CHAPTERS = [
  { id: "chapterWins", numeral: "I", label: "How it wins" },
  { id: "chapterRuns", numeral: "II", label: "How it runs" },
  { id: "chapterWeak", numeral: "III", label: "Where it's weak" },
] as const;

/** "3 (Clash)" → its number and its name. */
export function bracketParts(bracket: string): { number: string; name: string } {
  const m = /^(\S+)\s*(?:\((.*)\))?/.exec(bracket);
  return { number: m?.[1] ?? bracket, name: m?.[2] ?? "" };
}

export function bracketCrest(bracket: string): TemplateResult {
  return html`<span class="tc-crest" aria-hidden="true"
    ><b>${bracketParts(bracket).number}</b></span
  >`;
}

/** The four boxes beside and below the card art, which index.html places in the first corner. */
export function titleCardTemplate(story: DeckStory): TemplateResult {
  const { number, name } = bracketParts(story.bracket.bracket);
  const names = story.commanders.map(cardNameLinkHtml).join(" / ");
  const title = story.deckName || story.commanders.join(" / ") || "Your deck";
  return html`<div class="tc-box tc-who">
      <div class="tc-pips" aria-hidden="true">${story.colors.map((c) => manaSymbol(c, 24))}</div>
      <h3 class="tc-name">${title}</h3>
      ${
        names && title !== story.commanders.join(" / ")
          ? // Trusted: every name is escaped by cardNameLinkHtml; the separator is constant.
            html`<div class="tc-commander">${trustedHtml(names)}</div>`
          : nothing
      }
    </div>
    <div class="tc-box tc-spark">
      <span class="tc-label">Spark</span>
      <strong class="tc-spark-value">${story.spark.toFixed(1)}</strong>
    </div>
    <div class="tc-box tc-bracket">
      <span class="tc-label">Bracket</span>
      ${bracketCrest(story.bracket.bracket)}
      <strong class="tc-value">${name || number}</strong>
    </div>
    ${
      story.winCon
        ? html`<div class="tc-box tc-win">
            <span class="tc-label">Wins with</span>
            <strong class="tc-value">${story.winCon.label}</strong>
          </div>`
        : nothing
    }`;
}

const jumpsTemplate = () =>
  html`${CHAPTERS.map(
    (c) =>
      html`<button type="button" class="tc-jump" @click=${() => jump(c.id)}>
        <span class="tc-jump-num" aria-hidden="true">${c.numeral}</span><span>${c.label}</span>
      </button>`,
  )}`;

function jump(id: string): void {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

let latest = 0;

/** Draws the card at once; the art and its artist credit follow when Scryfall answers. */
export function renderTitleCard(story: DeckStory): void {
  const run = ++latest;
  const text = document.getElementById("titleCardText");
  const art = document.getElementById("titleCardArt");
  const credit = document.getElementById("titleCardCredit");
  if (!text || !art || !credit) return;
  render(titleCardTemplate(story), text);
  const jumps = document.getElementById("titleCardJumps");
  if (jumps) render(jumpsTemplate(), jumps);
  render(nothing, art);
  render(nothing, credit);
  const names = story.commanders.slice(0, 2);
  void Promise.all(names.map((name) => fetchCardImageUrl(name, "art_crop"))).then((urls) => {
    if (run !== latest) return; // a newer chart replaced this deck
    const shown = urls.filter((url): url is string => Boolean(url));
    render(html`${shown.map((url) => html`<img src=${url} alt="" />`)}`, art);
    render(artCredit(names), credit);
  });
}

/** Scryfall asks for the artist to be named wherever art is shown without the card's frame. */
export function artCredit(names: readonly string[]): string {
  const artists = [...new Set(names.map(cachedArtist).filter(Boolean))];
  return artists.length ? `Art by ${artists.join(" and ")} · © Wizards of the Coast` : "";
}
