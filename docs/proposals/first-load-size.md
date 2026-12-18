# Proposal: meet the first-load target (plan §10)

Status: **Option A chosen and built** (2026-12-17, ADR 0011, change doc `119`). The first load is now 1,119,953 gzip
bytes. Option B is declined (2026-12-18, `120`): the owner keeps the card text whole, since in some pods anything goes.

## The gap

Measured 2026-12-17 with `npm run build && npm run budget` (gzip bytes):

| Part                             | Bytes     |
| -------------------------------- | --------- |
| Code (JS, CSS, HTML)             | 488,354   |
| Boot data                        | 2,448,415 |
| of which the card database       | 1,941,812 |
| of which the Commander Spellbook | 473,166   |
| of which everything else         | ~33,400   |
| **Total first load**             | 2,936,769 |
| Plan §10 target                  | 1,500,000 |
| Gap                              | 1,436,770 |

Code is already a third of the target, so the target cannot be met by trimming code: the card database and the
Spellbook have to move. Inside the card database (35,984 cards), **Oracle text is two thirds of the bytes**:

| Card fields (gzip, each field alone)                  | Bytes     |
| ----------------------------------------------------- | --------- |
| Oracle text, front and back faces (`o`, `ob`)         | 1,306,330 |
| Names (`n`)                                           | 303,213   |
| Type lines (`t`)                                      | 103,807   |
| Everything else (costs, colours, mana value, tags, …) | ~181,000  |

Names, type lines and costs are what a first visit needs: the deck form's card search, decklist checking and Try a
Deck's list. Oracle text and the Spellbook are needed only when a deck is analysed (and by the card viewer).

## Options

### A. Load card text and the Spellbook after first paint (recommended)

Split the published card database into a **core** file (every field except Oracle text, about 590,000 bytes) and a
**text** file (about 1,306,000 bytes). The page loads code + core + the small datasets first (about 1,110,000
bytes, under the target), becomes usable, then fetches the text file and the Spellbook in the background. Charting a
deck waits for them if they have not arrived yet ("Loading card text…" on the existing loading bar).

- Scores stay byte-identical: the engine still sees whole card records, merged before analysis. Card tuple
  positions do not change (the text file fills position `o`/`ob`).
- Changes: the card-DB pipeline writes two files (and keeps writing the old one for older cached pages during a
  transition); `card-db-boot.ts` and the DB worker load in two stages; the budget script counts core + small
  datasets as "first load" and the text and Spellbook as "after first paint", with its own limit. ADR needed for
  that definition.
- Total bytes are unchanged; a first visit that charts a deck at once still downloads everything. The win is a
  usable page about twice as fast and a smaller download for visits that never chart (MyPods, PriceScry).
- Size: medium (pipeline, boot, worker, budget, e2e loading tests).

### B. Option A, plus smaller text

As A, and also make the text file smaller: leave out cards that can never be in a Commander deck (schemes, planes,
vanguards, Alchemy-only cards) and drop reminder text in the pipeline.

- Reminder text is used by a few engine patterns (`classify.ts` says so), so dropping it is an `/engine-change`
  with a golden diff, not a free saving. Removing unplayable cards is safe but small.
- Size: A plus one engine change.

### C. Fetch only the cards a deck uses

Shard the card database by name, like PriceScry's `cards/NNN.json.gz`, and fetch only the shards a decklist needs.
Smallest download, but the engine and several features look cards up across the whole database (Spellbook pieces,
near-miss combos, Deck Crafter suggestions, card search), so each of those needs a network path. Large redesign,
more requests, harder offline (PWA) behaviour.

### D. Change the target

Agree that §10 measures something else (for example "first load excluding card data") or raise it. No work, but
the target then no longer describes what a visitor downloads.

## Recommendation

**A**, then decide on B once A's numbers are measured. It meets the target as a "usable page" measure, keeps every
score byte-identical, and builds on the existing loading bar. The owner's choice is recorded as an ADR before any
code changes.
