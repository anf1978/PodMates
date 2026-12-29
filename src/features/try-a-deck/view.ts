// Escaped templates for every library screen; callbacks own navigation and deck selection.
import { artCredits, deckArt, deckFace, deckVars } from "../../ui/deck-art";
import { html, nothing, styleMap, type TemplateResult } from "../../ui/html";
import {
  ARCHETYPE_BLURBS,
  archetypeLabel,
  archetypes,
  decksAt,
  preconYears,
  styles,
  type Location,
  type SampleDeck,
} from "./state";

export interface Actions {
  close(): void;
  back(): void;
  navigate(location: Location): void;
  select(deck: SampleDeck): void;
}

function countText(count: number, noun = "deck"): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

/** A door into the library: art of a deck behind it, then its name, what it holds and how much. */
function door(
  [title, text, count]: [string | TemplateResult, string, string],
  art: SampleDeck | undefined,
  name: string,
  open: () => void,
  extra = "",
): TemplateResult {
  return html`<button
    class=${`tad-category-card deck-tile ${extra}`}
    style=${styleMap(deckVars(art?.commander ?? ""))}
    data-tad-action=${name}
    @click=${open}
  >
    ${deckFace(
      art?.commander ?? "",
      html`<b>${title}</b> <span>${text}</span> <span class="deck-soft">${count}</span>`,
    )}
  </button>`;
}

function home(decks: readonly SampleDeck[], actions: Actions): TemplateResult {
  const precons = decks.filter((deck) => deck.source === "precon");
  const curated = decks.filter((deck) => deck.source === "curated");
  const total = precons.length + curated.length;
  const archetypeCount = archetypes(decks).length;
  const showcase = decks.filter((deck) => deck.showcase);
  const newest = precons.reduce<SampleDeck | undefined>(
    (best, deck) => ((deck.year ?? 0) >= (best?.year ?? 0) ? deck : best),
    undefined,
  );
  return html`<div class="tad-category-grid">
    ${
      showcase.length
        ? door(
            [
              html`<span class="tad-category-card-showcase">Showcase decks</span>`,
              "Lists worth studying: tournament winners and combo references.",
              countText(showcase.length),
            ],
            showcase[0],
            "goto-showcase",
            () => actions.navigate({ view: "showcase-decks" }),
            "deck-tile-wide",
          )
        : nothing
    }
    ${door(
      [
        "Browse by archetype",
        "Voltron, Aristocrats, Spellslinger and more: find the plan you want.",
        `${total} decks across ${archetypeCount} archetypes`,
      ],
      curated.find((deck) => !deck.showcase),
      "goto-archetype-list",
      () => actions.navigate({ view: "archetype-list" }),
    )}
    ${door(
      [
        "Browse precon releases",
        "Official Commander precons by year and set, from 2011.",
        `${countText(precons.length, "precon")} so far`,
      ],
      newest,
      "goto-year-list",
      () => actions.navigate({ view: "year-list" }),
    )}
    <button
      class="tad-nav-row tad-style-door"
      data-tad-action="goto-style-list"
      @click=${() => actions.navigate({ view: "style-list" })}
    >
      <span class="tad-nav-label">Browse by exact style</span>
      <span class="tad-nav-count">${`${styles(decks).length} styles`}</span>
    </button>
  </div>`;
}

function deckButton(deck: SampleDeck, actions: Actions, hideArchetype = false, blend = false) {
  const label = blend
    ? `Primary: ${archetypeLabel(deck.archetype)} · ${deck.style}`
    : `${hideArchetype ? "" : archetypeLabel(deck.archetype) + " · "}${deck.style}${deck.source === "precon" ? " · " + deck.setName : deck.showcase ? " · showcase" : " · curated example"}`;
  return html`<button
    class=${`tad-option deck-tile${deck.showcase ? " deck-tile-wide" : ""}`}
    style=${styleMap(deckVars(deck.commander))}
    data-tad-action="load"
    data-tad-key=${deck.key}
    @click=${() => actions.select(deck)}
  >
    ${deckFace(
      deck.commander,
      html`<b class="tad-name">${deck.flavorName}</b>
        <span class="tad-commander" translate="no">${deck.commander}</span>
        <span class="tad-tagline">${deck.tagline}</span>
        <span class="tad-style deck-soft">${label}</span>`,
    )}
  </button>`;
}

const deckTiles = (tiles: readonly TemplateResult[]): TemplateResult =>
  html`<div class="deck-tiles">${tiles}</div>`;

/** The picture at the end of a row: one deck standing for the whole group. */
const rowArt = (deck: SampleDeck | undefined) =>
  deck ? html`<span class="tad-row-art">${deckArt(deck.commander)}</span>` : nothing;

function screen(
  decks: readonly SampleDeck[],
  location: Location,
  actions: Actions,
): {
  crumb: string;
  body: TemplateResult | TemplateResult[];
} {
  switch (location.view) {
    case "home":
      return { crumb: "", body: home(decks, actions) };
    case "archetype-list":
      return {
        crumb: "By archetype",
        body: html`<div class="tad-list">
          ${archetypes(decks).map((name) => {
            const count = decks.filter((deck) => deck.archetype === name).length;
            const blends = decks.filter(
              (deck) => deck.archetype !== name && deck.archetypeAlso?.includes(name),
            ).length;
            return html`<button
              class="tad-nav-row tad-art-row tad-archetype-row"
              data-tad-action="goto-archetype"
              data-tad-archetype=${name}
              @click=${() => actions.navigate({ view: "archetype-decks", archetype: name })}
            >
              ${rowArt(decks.find((deck) => deck.archetype === name))}
              <span class="tad-nav-label">${archetypeLabel(name)}</span>
              <span class="tad-archetype-blurb">${ARCHETYPE_BLURBS[name] || ""}</span>
              <span class="tad-nav-count"
                >${countText(count)}${
                  blends
                    ? html` <span class="tad-blend-hint"
                        >${`+${blends} blend${blends === 1 ? "" : "s"} in`}</span
                      >`
                    : ""
                }</span
              >
            </button>`;
          })}
        </div>`,
      };
    case "style-list":
      return {
        crumb: "By style",
        body: html`<div class="tad-list">
          ${styles(decks).map(
            (style) =>
              html`<button
                class="tad-nav-row"
                data-tad-action="goto-style"
                data-tad-style=${style}
                @click=${() => actions.navigate({ view: "style-decks", style })}
              >
                <span class="tad-nav-label">${style}</span>
                <span class="tad-nav-count"
                  >${countText(decks.filter((deck) => deck.style === style).length)}</span
                >
              </button>`,
          )}
        </div>`,
      };
    case "year-list":
      return {
        crumb: "By precon release",
        body: html`<div class="tad-list">
          ${preconYears(decks).map(
            (year) =>
              html`<button
                class="tad-nav-row tad-art-row"
                data-tad-action="goto-year"
                data-tad-year=${year}
                @click=${() => actions.navigate({ view: "set-list", year })}
              >
                ${rowArt(decks.find((deck) => deck.source === "precon" && deck.year === year))}
                <span class="tad-nav-label">${year}</span>
                <span class="tad-nav-count"
                  >${countText(decks.filter((deck) => deck.source === "precon" && deck.year === year).length)}</span
                >
              </button>`,
          )}
        </div>`,
      };
    case "set-list": {
      const precons = decks.filter(
        (deck) => deck.source === "precon" && deck.year === location.year,
      );
      return {
        crumb: `By precon release / ${location.year}`,
        body: html`<div class="tad-list">
          ${[...new Set(precons.map((deck) => deck.setName))].map(
            (setName) =>
              html`<button
                class="tad-nav-row tad-art-row"
                data-tad-action="goto-set"
                data-tad-year=${location.year}
                data-tad-set=${setName}
                @click=${() => actions.navigate({ view: "set-decks", year: location.year, setName: setName ?? "" })}
              >
                ${rowArt(precons.find((deck) => deck.setName === setName))}
                <span class="tad-nav-label">${setName}</span>
                <span class="tad-nav-count"
                  >${countText(precons.filter((deck) => deck.setName === setName).length)}</span
                >
              </button>`,
          )}
        </div>`,
      };
    }
    case "archetype-decks": {
      const blends = decks.filter(
        (deck) =>
          deck.archetype !== location.archetype && deck.archetypeAlso?.includes(location.archetype),
      );
      return {
        crumb: `By archetype / ${archetypeLabel(location.archetype)}`,
        body: html`${deckTiles(decksAt(decks, location).map((deck) => deckButton(deck, actions, true)))}
        ${
          blends.length
            ? html`<div class="tad-blend-divider">Also blends this in</div>
                ${deckTiles(blends.map((deck) => deckButton(deck, actions, false, true)))}`
            : ""
        }`,
      };
    }
    case "showcase-decks":
      return {
        crumb: "Showcase",
        body: deckTiles(decksAt(decks, location).map((deck) => deckButton(deck, actions))),
      };
    case "style-decks":
    case "set-decks":
      return {
        crumb:
          location.view === "style-decks"
            ? `By style / ${location.style}`
            : `By precon release / ${location.year} / ${location.setName}`,
        body: deckTiles(decksAt(decks, location).map((deck) => deckButton(deck, actions))),
      };
  }
}

export function loadingTemplate(close: () => void, message = "Loading..."): TemplateResult {
  return html`<button class="tad-close" id="tadCloseBtn" @click=${close}>Close ×</button>
    <h2>Try a deck</h2>
    <p class="tad-loading">${message}</p>`;
}

export function libraryTemplate(
  decks: readonly SampleDeck[],
  location: Location,
  actions: Actions,
): TemplateResult {
  const { crumb, body } = screen(decks, location, actions);
  return html`<button class="tad-close" id="tadCloseBtn" @click=${actions.close}>Close ×</button>
    <h2>Try a deck</h2>
    ${
      crumb
        ? html`<div class="tad-breadcrumb">
            <button class="tad-back" id="tadBackBtn" @click=${actions.back}>‹ Back</button>
            <span class="tad-crumb">${crumb}</span>
          </div>`
        : html`<p class="tad-sub">
            Pick an example to see how the app reads it, or browse real precon decklists.
          </p>`
    }
    ${body} ${artCredits()}`;
}
