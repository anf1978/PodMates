// @vitest-environment happy-dom
// Behaviour tests for Key Pieces & Combos, Synergy, Track Record, Centrality and the explainers.
// A one-off check also compared the rendered panels with the old inline code (see the PR).

import { describe, expect, it } from "vitest";
import type { ComboDetail } from "../../engine/types.ts";
import { render } from "../../ui/html.ts";
import { comboStepsFor } from "./key-pieces/combo-steps.ts";
import { comboBracketLine, comboHow, comboMergedItems } from "./key-pieces/combo-text.ts";
import { STRANDED_NOTE } from "./key-pieces/combos-view.ts";
import { keyPiecesTemplate, type KeyPiecesAgg } from "./key-pieces/key-pieces.ts";
import { gameChangerChipsHtml, linkifyKnownCardNames } from "./explainers/card-text.ts";
import { contributorsFor, type ContribAgg } from "./explainers/contributors.ts";
import { showExplainer, type ExplainerPorts } from "./explainers/index.ts";
import { ccKind, ccTileLabel } from "./centrality/glyphs.ts";
import { trackRecordTemplate } from "./synergy/track-record.ts";
import { strongestPairs } from "./synergy/sections.ts";

function combo(cards: string[], extra: Partial<ComboDetail> = {}): ComboDetail {
  return {
    cards,
    outcome: "infinite mana",
    infinite: true,
    bracketRelevant: true,
    winsAlone: false,
    commanderPiece: false,
    redundancy: 0,
    reliability: 1,
    totalCastCost: 4,
    pieceCosts: [2, 2],
    pieceCount: cards.length,
    matchedNames: [],
    ...extra,
  };
}

function mount(template: unknown): HTMLElement {
  const el = document.createElement("div");
  render(template, el);
  return el;
}

const ports = {
  comboCard: (name: string) => (name === "Isochron Scepter" ? { t: "Artifact", m: 2 } : null),
  spellbookDate: () => "2026-11-02T00:00:00Z",
  manaCurve: () => null,
  fetchImages: async () => ({ urlMap: { get: () => undefined, getOther: () => undefined } }),
};

const emptyAgg: KeyPiecesAgg = {
  gameChangers: [],
  fastManaCards: [],
  tutorCards: [],
  mldCards: [],
  staxCards: [],
  counterCards: [],
  commanders: [],
};

describe("combo text", () => {
  it("uses hand-written steps when every piece is present, accepting either alternative", () => {
    expect(comboStepsFor(["Kiki-Jiki, Mirror Breaker", "Deceiver Exarch"])).toMatch(
      /^Tap Kiki-Jiki/,
    );
    expect(comboStepsFor(["Kiki-Jiki, Mirror Breaker"])).toBeNull();
  });

  it("falls back to a template by outcome and says whether it finishes the game", () => {
    expect(comboHow("infinite mana", false)).toMatch(/makes more mana than it costs/);
    expect(comboHow("infinite mana", false)).toMatch(/usually needs a payoff to finish\.$/);
  });

  it("merges rows naming the same cards and lists wins before warps", () => {
    const items = comboMergedItems({
      detectedComboDetails: [
        combo(["A", "B"], { outcome: "infinite mana", comboClass: "warp" }),
        combo(["B", "A"], { outcome: "infinite storm count", comboClass: "warp" }),
        combo(["C", "D"], { outcome: "win the game", comboClass: "win" }),
      ],
      detectedCombos: ["a", "b", "c"],
    });
    expect(items.map((x) => x.d.cards)).toEqual([
      ["C", "D"],
      ["A", "B"],
    ]);
    expect(items[1]!.d.outcome).toBe("infinite mana and infinite storm count");
  });

  it("explains the bracket effect from piece count, payoff and speed", () => {
    expect(
      comboBracketLine({ pieceCount: 3, cards: [], bracketRelevant: true, winsAlone: true }, 3),
    ).toMatch(/none/);
    expect(
      comboBracketLine({ pieceCount: 2, cards: [], bracketRelevant: true, winsAlone: true }, 3),
    ).toMatch(/Bracket 4/);
    expect(
      comboBracketLine({ pieceCount: 2, cards: [], bracketRelevant: true, winsAlone: false }, 3),
    ).toMatch(/needs a payoff/);
    // Dec 2026 rules: a slow two-card combo is Bracket 4 as well; speed is only shown.
    expect(
      comboBracketLine({ pieceCount: 2, cards: [], bracketRelevant: true, winsAlone: true }, 8),
    ).toMatch(/Bracket 4 at least.*about turn 8/);
    expect(
      comboBracketLine({ pieceCount: 2, cards: [], bracketRelevant: false, winsAlone: true }, 3),
    ).toBe("Bracket effect: none.");
  });
});

describe("Key pieces and combos", () => {
  it("is hidden when the deck has nothing to show", () => {
    expect(keyPiecesTemplate(ports, emptyAgg)).toBeNull();
  });

  it("lists combo lines with result, pieces, snapshot date and a picture row", () => {
    const el = mount(
      keyPiecesTemplate(ports, {
        ...emptyAgg,
        commanders: ["Isochron Scepter"],
        detectedComboDetails: [
          combo(["Isochron Scepter", "Dramatic Reversal"], {
            matchedNames: ["Isochron Scepter", "Dramatic Reversal"],
          }),
        ],
        detectedCombos: ["Isochron Scepter + Dramatic Reversal (infinite mana)"],
        staxCards: Array.from({ length: 13 }, (_, i) => "Tax " + i),
      }),
    );
    const block = el.querySelector(".kp-combo")!;
    expect(block.classList.contains("kp-combo-warp")).toBe(true);
    expect(block.querySelector(".kp-result")!.textContent).toBe("Result: Infinite mana");
    expect(block.querySelector(".kp-how-text")!.textContent).toMatch(/^Imprint Dramatic Reversal/);
    expect(block.querySelector(".kp-role")!.textContent).toBe(
      "Isochron Scepter – Your commander · Artifact · MV 2",
    );
    expect(JSON.parse(block.querySelector(".kp-thumbs")!.getAttribute("data-names")!)).toHaveLength(
      2,
    );
    expect(el.querySelector(".kp-footer")!.textContent).toContain("(snapshot of 2026-11-02)");
    expect(el.textContent).toContain("Tax 11…");
    expect(block.querySelector(".kp-alts")).toBeNull();
  });

  it("names the deck's other payoffs on a loop + payoff line (086)", () => {
    const loop = ["Kiki-Jiki, Mirror Breaker", "Felidar Guardian"];
    const el = mount(
      keyPiecesTemplate(ports, {
        ...emptyAgg,
        detectedComboDetails: [
          combo([...loop, "Impact Tremors / Purphoros, God of the Forge / Warleader's Call"], {
            outcome: "infinite damage as each creature enters",
            winsAlone: true,
            source: "payoff",
            matchedNames: [...loop, "Impact Tremors"],
          }),
        ],
        detectedCombos: ["Kiki-Jiki + Felidar Guardian + Impact Tremors / … (infinite damage)"],
      }),
    );
    const alts = el.querySelector(".kp-alts")!;
    expect(alts.textContent).toMatch(/^2 more payoffs in your deck work with this loop:/);
    expect([...alts.querySelectorAll(".kp-chip")].map((c) => c.textContent)).toEqual([
      "Purphoros, God of the Forge",
      "Warleader's Call",
    ]);
    expect(JSON.parse(el.querySelector(".kp-thumbs")!.getAttribute("data-names")!)).toHaveLength(3);
  });
});

describe("either-or alternatives in the deck (087)", () => {
  const twin = combo(
    ["Kiki-Jiki, Mirror Breaker / Splinter Twin", "Pestermite / Deceiver Exarch"],
    {
      outcome: "infinite tokens",
      matchedNames: ["Kiki-Jiki, Mirror Breaker", "Pestermite"],
    },
  );
  const keyPieces = (deckCardNames?: string[]) =>
    mount(
      keyPiecesTemplate(ports, {
        ...emptyAgg,
        detectedComboDetails: [twin],
        detectedCombos: ["Kiki-Jiki / Splinter Twin + Pestermite / Deceiver Exarch"],
        ...(deckCardNames ? { deckCardNames } : {}),
      }),
    );

  it("names each slot's other cards that are in the deck, and only those", () => {
    const el = keyPieces(["Kiki-Jiki, Mirror Breaker", "Pestermite", "Deceiver Exarch", "Forest"]);
    const rows = [...el.querySelectorAll(".kp-alts")].map((r) => r.textContent);
    expect(rows).toEqual(["Also in your deck in place of Pestermite: Deceiver Exarch"]);
  });

  it("shows one row per slot when both slots have alternatives", () => {
    const el = keyPieces([
      "Kiki-Jiki, Mirror Breaker",
      "Splinter Twin",
      "Pestermite",
      "Deceiver Exarch",
    ]);
    expect([...el.querySelectorAll(".kp-alts")].map((r) => r.textContent)).toEqual([
      "Also in your deck in place of Kiki-Jiki, Mirror Breaker: Splinter Twin",
      "Also in your deck in place of Pestermite: Deceiver Exarch",
    ]);
  });

  it("shows nothing when the deck holds no alternative, or its names are unknown", () => {
    expect(
      keyPieces(["Kiki-Jiki, Mirror Breaker", "Pestermite"]).querySelector(".kp-alts"),
    ).toBeNull();
    expect(keyPieces().querySelector(".kp-alts")).toBeNull();
  });
});

describe("fill-in pieces (097)", () => {
  const altar = combo(
    ["Ashnod's Altar", "Mikaeus, the Unhallowed", "Kitchen Finks / Murderous Redcap"],
    {
      outcome: "Infinite colorless mana",
      source: "spellbook",
      matchedNames: ["Ashnod's Altar", "Mikaeus, the Unhallowed", "Kitchen Finks"],
      fillIns: [null, null, "Persist Creature"],
    },
  );
  it("says which card fills the piece and lists the others in the deck", () => {
    const el = mount(
      keyPiecesTemplate(ports, {
        ...emptyAgg,
        detectedComboDetails: [altar],
        detectedCombos: ["Ashnod's Altar + Mikaeus + Kitchen Finks / Murderous Redcap"],
        deckCardNames: [
          "Ashnod's Altar",
          "Mikaeus, the Unhallowed",
          "Kitchen Finks",
          "Murderous Redcap",
        ],
      }),
    );
    expect(
      [...el.querySelectorAll(".kp-alts")].map((r) => r.textContent?.replace(/\s+/g, " ").trim()),
    ).toEqual([
      "Kitchen Finks fills the piece any Persist Creature. Also in your deck: Murderous Redcap",
    ]);
  });
  it("suggests a missing piece by its kind, with examples", () => {
    const el = mount(
      keyPiecesTemplate(ports, {
        ...emptyAgg,
        comboNear: [
          {
            missing: "Persist Creature",
            mv: 0,
            count: 1,
            best: 100,
            fillIn: { choices: 12, examples: ["Kitchen Finks", "Glen Elendra Archmage"] },
            lines: [
              {
                held: ["Ashnod's Altar", "Mikaeus, the Unhallowed"],
                outcome: "Infinite colorless mana",
                win: false,
                inf: true,
                len: 3,
                cmdr: false,
                source: "spellbook",
                rank: 100,
              },
            ],
          },
        ],
      }),
    );
    expect(el.querySelector(".kp-near-head")!.textContent!.replace(/\s+/g, " ").trim()).toBe(
      "+ any Persist Creature 12 cards in your colours fit · completes 1 line",
    );
    expect(
      [...el.querySelectorAll(".kp-near .kp-alts .kp-chip")].map((c) => c.textContent),
    ).toEqual(["Kitchen Finks", "Glen Elendra Archmage"]);
  });
});

describe("two-card loops grouped by a shared piece (089)", () => {
  const loop = (a: string, b: string, what: string) => ({
    name: `${a} + ${b} (${what})`,
    cards: [a, b],
    pieceCosts: [4, 4],
  });
  const loops = [
    loop("Felidar Guardian", "Sakashima the Impostor", "infinite creature ltb"),
    loop("Felidar Guardian", "Saheeli Rai", "infinite creature tokens with haste"),
    loop("Felidar Guardian", "Aminatou, the Fateshifter", "infinite creature etb"),
    loop("Felidar Guardian", "Kiki-Jiki, Mirror Breaker", "infinite creature tokens with haste"),
    loop("Najeela, the Blade-Blossom", "Grim Hireling", "near-infinite artifact etb"),
  ];

  it("shows one block per shared piece, listing each partner and its result", () => {
    const el = mount(keyPiecesTemplate(ports, { ...emptyAgg, infiniteLoopTwoCard: loops }));
    const blocks = [...el.querySelectorAll(".kp-combo-loop")];
    expect(blocks).toHaveLength(2);
    const felidar = blocks[0]!;
    expect(felidar.querySelector(".kp-loop-what")!.textContent).toBe(
      "Felidar Guardian loops with any one of these 4 cards in your deck, so losing one partner does not stop it:",
    );
    expect([...felidar.querySelectorAll(".kp-loop-partner")].map((r) => r.textContent)).toEqual([
      "Sakashima the Impostor – infinite creature ltb",
      "Saheeli Rai – infinite creature tokens with haste",
      "Aminatou, the Fateshifter – infinite creature etb",
      "Kiki-Jiki, Mirror Breaker – infinite creature tokens with haste",
    ]);
    expect(
      JSON.parse(felidar.querySelector(".kp-thumbs")!.getAttribute("data-names")!),
    ).toHaveLength(5);
    expect(blocks[1]!.querySelector(".kp-loop-what")!.textContent).toMatch(
      /^Near-infinite artifact etb/,
    );
    expect(el.querySelector(".kp-count")!.textContent).toContain("5 two-card loops");
  });
});

const noCards: ContribAgg = {
  fastManaCards: [],
  rampCards: [],
  reanimateCards: [],
  tutorCards: [],
  protectionCards: [],
  staxCards: [],
  counterCards: [],
  discardCards: [],
  mldCards: [],
  gameChangers: [],
  detectedCombos: [],
};

describe("explainers", () => {
  it("escapes Game Changer chips and marks the ones with a reason", () => {
    expect(gameChangerChipsHtml(["Rhystic Study", "<b>"])).toBe(
      '<span class="gc-chip gc-chip-clickable" data-gc-card="Rhystic Study">Rhystic Study</span> <span class="gc-chip">&lt;b&gt;</span>',
    );
  });

  it("links the longest known name first without touching links already inserted", () => {
    const out = linkifyKnownCardNames("Ashling, the Extinguisher and Ashling", [
      "Ashling",
      "Ashling, the Extinguisher",
    ]);
    expect(out.match(/data-card-name="Ashling, the Extinguisher"/g)).toHaveLength(1);
    expect(out.match(/data-card-name="Ashling"/g)).toHaveLength(1);
  });

  it("lists contributing cards for an axis, capped and escaped", () => {
    const agg = {
      tutorCards: ["Demonic Tutor"],
      protectionCards: ["A", "B", "C", "D", "E", "F", "G"],
    } as Partial<ContribAgg>;
    const out = contributorsFor({ ...noCards, ...agg }, null, "consistency");
    expect(out).toContain("Tutors: ");
    expect(out).toContain('data-card-name="F"');
    expect(out).not.toContain('data-card-name="G"');
    expect(out).toContain("…");
  });

  it("opens the axis explainer with this deck's percentile", () => {
    const explainerPorts: ExplainerPorts = {
      agg: () => null,
      winCons: () => null,
      scores: () => ({ speed: 6.2 }),
      commandSpark: () => null,
      centrality: () => null,
      axes: () => [{ key: "speed", label: "Speed" }],
      sparkPercentile: () => 50,
      axisPercentile: () => 81,
      tierPlacement: () => "most precons",
      referenceSummary: () => "224 decks",
    };
    showExplainer(explainerPorts, "speed");
    const dialog = document.querySelector("#tadOverlay")!;
    expect(dialog.querySelector("h2")!.textContent).toBe("How was this built?");
    expect(dialog.querySelector(".ex-pct")!.textContent).toBe(
      "This deck's Speed of 6.2 sits at the 81st percentile of the PodMates reference set (224 decks, not all Commander decks). It scores higher than most precons.",
    );
    (dialog.querySelector("#tadCloseBtn") as HTMLElement).click();
  });
});

describe("Centrality and track record", () => {
  it("names a tile by card type, and a land by the colours it makes", () => {
    expect(ccKind("Artifact Creature — Golem")).toBe("creature");
    expect(ccTileLabel({ t: "Land", pm: "WG" })).toBe("Land, makes white/green");
  });

  it("shows tier rows and the build comparison", () => {
    const el = mount(
      trackRecordTemplate(
        [{ n: "Uril", t: "B", w: 24.56, g: 1500, r: 40 }],
        {
          direction: "underbuilt",
          tierRecord: { n: "Uril", t: "B", w: 24.56, g: 1500, r: 40 },
          detail: "Low for this commander.",
        },
        1284,
      ),
    );
    expect(el.querySelector(".tr-tier")!.className).toBe("tr-tier tr-tier-B");
    expect(el.querySelector(".tr-stats")!.textContent).toBe(
      "24.6% win rate · 1,500 tracked games · ranked #40 of 1,284",
    );
    expect(el.querySelector(".tr-disc")!.classList.contains("tr-under")).toBe(true);
  });

  it("keeps the strongest pairs in score order and escapes reasons", () => {
    const el = mount(
      strongestPairs([
        { a: "A", b: "B", score: 1, reasons: ["low"] },
        { a: "C", b: "D", score: 5, reasons: ["<script>"] },
      ]),
    );
    expect(el.querySelector(".syn-edge-why")!.textContent).toBe("<script>");
    expect(el.querySelectorAll("script")).toHaveLength(0);
  });
});

describe("stranded infinite mana (098)", () => {
  const line = (stranded: boolean) =>
    combo(["Basalt Monolith", "Rings of Brighthearth"], {
      outcome: "Infinite colorless mana",
      source: "spellbook",
      comboClass: "warp",
      winsAlone: false,
      ...(stranded ? { stranded } : {}),
    });
  const render = (stranded: boolean) =>
    mount(
      keyPiecesTemplate(ports, {
        ...emptyAgg,
        detectedComboDetails: [line(stranded)],
        detectedCombos: ["Basalt Monolith + Rings of Brighthearth"],
      }),
    );
  it("says nothing in the deck spends the mana", () => {
    expect(render(true).querySelector(".kp-stranded")?.textContent).toBe(STRANDED_NOTE);
  });
  it("says nothing more when the mana has a use", () => {
    expect(render(false).querySelector(".kp-stranded")).toBeNull();
  });
});

describe("setup needs (099)", () => {
  const bond = (setupNeeds: ComboDetail["setupNeeds"]) =>
    mount(
      keyPiecesTemplate(ports, {
        ...emptyAgg,
        detectedComboDetails: [
          combo(["Sanguine Bond", "Exquisite Blood"], {
            outcome: "Infinite lifeloss",
            source: "spellbook",
            comboClass: "win",
            winsAlone: true,
            setupNeeds,
          }),
        ],
        detectedCombos: ["Sanguine Bond + Exquisite Blood"],
      }),
    );
  const text = (el: HTMLElement) =>
    [...el.querySelectorAll(".kp-need")].map((n) => n.textContent?.trim());
  it("names the deck's cards that meet a need", () => {
    const cards = ["Ajani's Pridemate", "Soul Warden", "Lightning Helix", "Vito", "Zulaport"];
    expect(text(bond([{ need: "gain life", cards }]))).toEqual([
      "Needs a way to gain life: Ajani's Pridemate, Soul Warden, Lightning Helix, Vito and 1 more in your deck.",
    ]);
  });
  it("says when nothing meets it, and when PodMates does not check it", () => {
    const el = bond([
      { need: "gain life", cards: [] },
      { need: "untap a land", cards: null },
    ]);
    expect(text(el)).toEqual([
      "Needs a way to gain life: nothing in your deck does this yet, so the line counts for half.",
      "Needs a way to untap a land. PodMates does not check this one yet.",
    ]);
    expect(el.querySelectorAll(".kp-need-unmet")).toHaveLength(1);
  });
});
