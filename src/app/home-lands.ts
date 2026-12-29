// Shows the player's background lands (160): the open deck's colours on Deck chart, the home land everywhere else.
// Table mode puts its own <pm-lands> behind the player whose turn it is.
import { mount } from "../features/home-lands";
import { currentTheme } from "../features/themes/apply";
import { findTheme } from "../features/themes/palette";
import {
  landColors,
  landPicture,
  landSet,
  loadHomeLands,
  saveHomeLands,
  type HomeLands,
} from "../services/home-lands";
import { on } from "../services/events";
import { commanderColors } from "../ui/deck-art";
import { html, nothing, render } from "../ui/html";
import { setLandSource } from "../ui/land-backdrop";

let lands = loadHomeLands();
let deck: string[] | null = null;
let onDeckChart = true;

function show(): void {
  const set = landSet(lands);
  document.documentElement.toggleAttribute("data-home-lands", !!set);
  const theme = [...(findTheme(currentTheme())?.colors ?? "")];
  setLandSource((colors) =>
    set
      ? landColors(lands, colors ? [...colors] : null, theme).map((c) => landPicture(set, c))
      : [],
  );
  const page = document.getElementById("pageLands");
  page?.setAttribute("colors", (onDeckChart && deck ? deck : []).join(""));
  const credit = document.getElementById("landCredit");
  if (credit)
    render(set ? html`${`Background: ${set.name} lands, art by ${set.artist}`}` : nothing, credit);
}

function setDeck(commanders: readonly string[]): void {
  deck = commanders.length ? commanderColors(commanders) : null;
  show();
}

on("chart:commanders", setDeck);
on("form:filled", () => {
  const commander = document.querySelector<HTMLInputElement>("#commanderInput")?.value.trim();
  setDeck(commander ? [commander] : []);
});
on("mode:shown", (mode) => {
  onDeckChart = mode === "single";
  show();
});
new MutationObserver(show).observe(document.documentElement, {
  attributeFilter: ["data-pm-theme"],
});

on("profile:lands", (area) =>
  mount(area, {
    current: () => lands,
    apply(value: HomeLands) {
      lands = value;
      saveHomeLands(value);
      show();
    },
  }),
);

// The art over the header is at its clearest; further down the page it steps back for the text.
const header = document.querySelector("header");
if (header && typeof IntersectionObserver === "function")
  new IntersectionObserver(([entry]) =>
    document.documentElement.toggleAttribute("data-lands-deep", !entry!.isIntersecting),
  ).observe(header);

show();
