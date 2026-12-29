// A deck's official bracket as a gold shield (deck-art.css), with the bracket's name kept apart.
import { html, type TemplateResult } from "./html.ts";

/** "3 (Clash)" as its number and its name. */
export function bracketParts(bracket: string): { number: string; name: string } {
  const m = /^(\S+)\s*(?:\((.*)\))?/.exec(bracket);
  return { number: m?.[1] ?? bracket, name: m?.[2] ?? "" };
}

export function bracketCrest(bracket: string): TemplateResult {
  return html`<span class="tc-crest" aria-hidden="true"
    ><b>${bracketParts(bracket).number}</b></span
  >`;
}
