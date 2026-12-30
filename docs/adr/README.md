# Decisions

One short record per lasting decision: the situation, what was decided and what follows from it. A new one takes the next
number and a row here. When a decision changes, revise its record and say so in its **Status** line.

| ADR                                   | Decision                                                                     | Status                                |
| ------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------- |
| [0001](0001-development-workflow.md)  | Sessions push their own branch; it merges and deploys itself once CI passes  | Accepted                              |
| [0002](0002-ui-approach.md)           | Plain DOM with lit-html templates, no framework                              | Accepted                              |
| [0003](0003-pricescry-location.md)    | PriceScry stays in this repository                                           | Accepted                              |
| [0004](0004-hosting.md)               | GitHub Pages, deployed through Actions                                       | Accepted                              |
| [0005](0005-generated-data.md)        | Generated datasets are published on the `data` branch                        | Accepted                              |
| [0006](0006-history-rewrite.md)       | No rewrite of the git history                                                | Accepted (deferred, none planned)     |
| [0007](0007-typescript-strictness.md) | Strict TypeScript, with a bridge for the remaining JavaScript                | Accepted                              |
| [0008](0008-no-pr-previews.md)        | No preview site for pull requests                                            | Accepted                              |
| [0009](0009-code-budget-800k.md)      | Code budget of 800,000 gzip bytes                                            | Accepted                              |
| [0010](0010-bracket-rules-reading.md) | How the Commander Brackets are read from a decklist                          | Point 1 accepted; points 2–4 proposed |
| [0011](0011-first-load-card-split.md) | The first load is the code and the card core; card text and Spellbook follow | Accepted                              |
