# src/ui: shared primitives

Look here before writing a dialog, list, number or picture of your own. `src/ui` imports only its own files and `src/shared`;
anything it needs from above is handed in (`setAvatarArtSource()`, `setDeckArtSource()`). Each file's first lines say more.

| For…               | Use                                                                                                                                |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Templates          | `html.ts`, the only file that imports lit-html                                                                                     |
| Dialogs            | `tad-modal.ts` (the usual look), `modal.ts` (underneath it), `info-modal.ts` (read-only), `confirm.ts`                             |
| Messages           | `toast.ts`, `status.ts`, `tooltip.ts`                                                                                              |
| Lists and tables   | `card-search.ts` (pick a card), `decks-table.ts` (sortable decks), `tabs.ts`                                                       |
| Cards and mana     | `card-name.ts` (tap to see the art), `mana-symbol.ts`                                                                              |
| Numbers and charts | `radar-chart.ts`, `count-up.ts` (numbers that count up into view), `format.ts`                                                     |
| A deck             | `deck-art.ts` (tile, thumb, banner, two sides facing off, empty screen), `deck-colors.ts` (accents), `bracket-crest.ts`            |
| A player           | `avatar.ts` (`playerAvatar(uid, name)`), with `avatar-model.ts`, `avatar-symbols.ts` and `avatar-canvas.ts` (for pictures)         |
| Badges             | `badge-shelf.ts` (on screen), `badge-list.ts` (the badges), `badge-model.ts` (who holds them), `badge-tiers.ts` (tiers and series) |
| Pictures to share  | `share-picture.ts`: drawn on the device, never uploaded                                                                            |
| Games in progress  | `turn-tracker.ts` (turns and clocks), `resume-bar.ts` (games still going)                                                          |
| The page itself    | `land-backdrop.ts` (`<pm-lands>`), and the nets `main.ts` installs: `back-close.ts`, `sticky-close.ts`, `collapse-footer.ts`       |

## Rules

- **Saved ids are permanent.** Accounts store the ids of badges, avatar symbols, colours and frames: add to the end, never
  rename, remove or reuse one.
- **Raw markup:** `trustedHtml()` is the only way in, only for markup this app made itself, with a `Trusted:` comment beside the
  call saying where it comes from. Never user, pod, deck or network text.
- **Dialogs:** open them with `openTadOverlay()`. It replaces the open one; `{ stacked: true, id }` puts it on top. Close with
  `closeTryADeckModal()` or `closeModal(el)`, never `el.remove()`, which skips the focus, scroll and Back-button clean-up. Set the
  width with `modalStyle`, not `style.cssText`, which wipes the dialog's own `outline: none`.
- **Deck art:** end every dialog or panel that shows it with `artCredits()`. Scryfall asks for the artist's name.
- **Deck colours** dress lines, borders and symbols, never text: only the theme's text colours are checked for contrast.

## lit traps

- Rendering **appends** to an element that already holds static markup: clear it once first, as `services/boot-status.ts` does.
- Keep each run of text **one interpolation**: `` html`${pct}%` `` makes two text nodes, which Chrome lays out slightly
  differently. For the same reason a list of names joined by commas stays one text node.
