// Escaped templates for the pod's grouped journal and its existing panel structure.
import { html, nothing, type TemplateResult } from "../../ui/html";
import { artCredits, emptyNote } from "../../ui/deck-art";
import { groupChronicles, type ChroniclesState } from "./state";
import { storyCard, type StoryActions } from "./story-view";

export function panelTemplate(): TemplateResult {
  return html`
    <div id="chroniclesSurveysArea"></div>
    <details class="panel-collapsible">
      <summary class="panel-toggle">Chronicles and stories</summary>
      <div id="matchHistoryBody">
        <p class="chronicles-intro">
          Your pod's shared nights, grouped by gathering, visible to every member. Capture lessons
          and fun — not just who won.
        </p>
        <div id="chroniclesPods"></div>
        <div id="matchLogArea" class="chronicles-log"></div>
        <div id="chroniclesClearArea" class="row chronicles-clear"></div>
      </div>
    </details>
  `;
}

/** Whose Chronicles to read, for a player in more than one pod. */
export function podsTemplate(
  pods: readonly { id: string; name: string }[],
  active: string | null,
  choose: (id: string) => void,
): TemplateResult | typeof nothing {
  if (pods.length < 2) return nothing;
  return html`<div class="chron-pods" role="group" aria-label="Whose Chronicles">
    ${pods.map(
      (pod) =>
        html`<button
          type="button"
          class="ghost"
          aria-pressed=${pod.id === active}
          @click=${() => choose(pod.id)}
        >
          ${pod.name}
        </button>`,
    )}
  </div>`;
}

export const loadingTemplate = (): TemplateResult =>
  html`<p class="chronicles-intro" role="status">Opening the Chronicles…</p>`;

/** How many battles the journal opens with, and how many more each press adds. */
export const PAGE = 6;

export function historyTemplate(
  state: ChroniclesState,
  actions: StoryActions,
  limit = PAGE,
): TemplateResult {
  if (!state.entries.length)
    return emptyNote(
      "book",
      "No chapters yet. Host a gathering, chart a battle and press Battle over to start your Chronicles.",
    );
  const older = state.entries.length - limit;
  return html`${[...groupChronicles(state.entries.slice(0, limit))].map(
    ([title, entries]) => html`
      <div class="chronicles-group">
        <h3 class="chronicles-heading">${title}</h3>
        ${entries.map((entry) => storyCard(entry, state, actions))}
      </div>
    `,
  )}
  ${
    older > 0
      ? html`<button type="button" class="ghost chron-more" @click=${actions.more}>
          ${`Show older battles (${older})`}
        </button>`
      : nothing
  }
  ${artCredits()}`;
}
