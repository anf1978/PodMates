// A deck's own accent colours, from its commander's colour identity. They dress lines, borders and
// symbols only: text keeps the theme's colours, whose contrast is checked (src/features/themes).

const ACCENT: Record<string, string> = {
  W: "#f3ebcb",
  U: "#62b0f2",
  B: "#b49ae0",
  R: "#f5667b",
  G: "#66c45f",
};
const COLORLESS = "#b9b2a6";
const ORDER = ["W", "U", "B", "R", "G"];

/** Colour letters in WUBRG order; colourless decks get "C". */
export function deckColors(identities: readonly (string | null | undefined)[]): string[] {
  const held = new Set(identities.flatMap((ci) => [...(ci || "")]));
  const colors = ORDER.filter((c) => held.has(c));
  return colors.length ? colors : ["C"];
}

export const deckAccents = (colors: readonly string[]): string[] =>
  colors.map((c) => ACCENT[c] ?? COLORLESS);

/** --deck-1..3 and --deck-gradient, for a template's `styleMap`. */
export function deckColorVars(colors: readonly string[]): Record<string, string> {
  const accents = deckAccents(colors);
  const stops = accents.length > 1 ? accents : [...accents, ...accents];
  const at = (i: number) => accents[i % accents.length] ?? COLORLESS;
  return {
    "--deck-1": at(0),
    "--deck-2": at(1),
    "--deck-3": at(2),
    "--deck-gradient": `linear-gradient(90deg, ${stops.join(", ")})`,
  };
}

/** Sets the same variables on an element; its descendants' CSS reads them. */
export function applyDeckColors(el: HTMLElement, colors: readonly string[]): void {
  for (const [name, value] of Object.entries(deckColorVars(colors)))
    el.style.setProperty(name, value);
}
