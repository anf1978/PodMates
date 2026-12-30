// The small "?" button that opens a panel's explainer (handled by the delegated click in
// explainers/index.ts through its data-explain key).

import { html } from "../../../ui/html.ts";

export function explainerButton(key: string) {
  // prettier-ignore
  return html` <button class="info-btn" data-explain=${key} title="How is this calculated?">?</button>`;
}
