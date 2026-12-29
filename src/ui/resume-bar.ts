// "Still going" bars for games that were open when the app was closed (wired in src/app/resume-game.ts).
import { html, type TemplateResult } from "./html";

export interface ResumeItem {
  name: string;
  detail: string;
  resume(): void;
  discard(): void;
}

export const resumeBars = (items: readonly ResumeItem[]): TemplateResult =>
  html`${items.map(
    (item) =>
      html`<div class="resume-bar" role="group" aria-label=${`${item.name}, still going`}>
        <div class="resume-text"><b>${item.name} is still going</b><span>${item.detail}</span></div>
        <button type="button" @click=${item.resume}>Resume</button>
        <button type="button" class="ghost" @click=${item.discard}>End it</button>
      </div>`,
  )}`;
