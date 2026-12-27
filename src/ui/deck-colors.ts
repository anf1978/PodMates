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

/** Sets --deck-1..3 and --deck-gradient on an element; its descendants' CSS reads them. */
export function applyDeckColors(el: HTMLElement, colors: readonly string[]): void {
  const accents = deckAccents(colors);
  for (let i = 0; i < 3; i++)
    el.style.setProperty(`--deck-${i + 1}`, accents[i % accents.length] ?? COLORLESS);
  const stops = accents.length > 1 ? accents : [...accents, ...accents];
  el.style.setProperty("--deck-gradient", `linear-gradient(90deg, ${stops.join(", ")})`);
}
