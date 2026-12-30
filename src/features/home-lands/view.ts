// Background lands in My profile: the set whose art to show, the land that is home, and whether the background
// follows the deck. Each set shows its five cards, small.
import { LAND_COLORS, LAND_NAMES, LAND_SETS, type LandSet } from "../../data/home-lands";
import { landPicture, type HomeLands } from "../../services/home-lands";
import { html, nothing, type TemplateResult } from "../../ui/html";
import { manaSymbol } from "../../ui/mana-symbol";

const fan = (set: LandSet): TemplateResult =>
  html`<span class="hl-fan" aria-hidden="true"
    >${LAND_COLORS.map((color) => html`<img src=${landPicture(set, color, "small")} alt="" loading="lazy" />`)}</span
  >`;

export function homeLandsView(
  value: HomeLands,
  choose: (change: Partial<HomeLands>) => void,
): TemplateResult {
  const art = (id: string, name: string, note: string, picture: unknown = nothing) =>
    html`<button
      type="button"
      role="radio"
      class="ghost hl-choice"
      data-land-art=${id}
      aria-checked=${value.art === id ? "true" : "false"}
      @click=${() => choose({ art: id })}
    >
      ${picture}<strong>${name}</strong><small>${note}</small>
    </button>`;
  const home = (id: HomeLands["home"], label: unknown) =>
    html`<button
      type="button"
      role="radio"
      class="ghost hl-home"
      data-land-home=${id}
      aria-checked=${value.home === id ? "true" : "false"}
      @click=${() => choose({ home: id })}
    >
      ${label}
    </button>`;
  return html`<p class="hl-note">
      Full-art lands behind the whole app. Your choice is saved on this device only.
    </p>
    <div role="radiogroup" aria-label="Land art" class="hl-choices">
      ${art("off", "No lands", "The plain background")}
      ${art("daily", "Surprise me", "A different set each day")}
      ${LAND_SETS.map((set) => art(set.id, set.name, `Art by ${set.artist}`, fan(set)))}
    </div>
    ${
      value.art === "off"
        ? nothing
        : html`<label class="hl-follow"
              ><input
                type="checkbox"
                id="homeLandsFollow"
                .checked=${value.follow}
                @change=${(event: Event) =>
                  choose({ follow: (event.target as HTMLInputElement).checked })}
              /><span
                >Change with the deck<small
                  >A deck's own colours when you open it, one land fading into the next, and each
                  player's on their turn in Table mode.</small
                ></span
              ></label
            >
            <h4 class="hl-title">${value.follow ? "When no deck is open" : "Always show"}</h4>
            <div role="radiogroup" aria-label="Your land" class="hl-homes">
              ${home("theme", "Match my colour theme")}
              ${LAND_COLORS.map((color) => home(color, html`${manaSymbol(color, 18)}<span>${LAND_NAMES[color]}</span>`))}
            </div>`
    }`;
}
