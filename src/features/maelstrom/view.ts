// Mana Maelstrom templates: setup, upkeep, the Boon on the stack, the table and the log.
// All player and deck text is escaped by lit.
import { boonById, type BoonTier } from "../../data/maelstrom-boons";
import { html, nothing, svg, type TemplateResult } from "../../ui/html";
import { diceIn, rollCall, textParts } from "./dice";
import type { DrawnBoon } from "./draw";
import {
  activeSeat,
  lastMana,
  nextSeat,
  lastTurn,
  archmages,
  phase,
  seatLabel,
  type MaelstromGame,
  type Turn,
} from "./state";
import { AXIS_LABEL, TIER_LABEL } from "./tiers";
import { logView, tableView } from "./game-log";
import { turnTrackerView } from "./turn-tracker";

export interface ViewActions {
  close(): void;
  move(index: number, delta: -1 | 1): void;
  begin(): void;
  mana(value: number): void;
  summon(): void;
  eyeRoll(d100: number): void;
  settle(outcome: "resolved" | "countered"): void;
  undo(): void;
  /** Ends the turn and summons the next player's Boon with the mana entered. */
  passTurn(): void;
  toggleOut(seat: number): void;
  end(): void;
}

export interface ViewState {
  /** The mana being entered for the next player's upkeep. */
  mana: number;
  confirmingEnd: boolean;
}

const spark = (value: number): string => `Spark ${value.toFixed(1)}`;

function setupView(game: MaelstromGame, a: ViewActions): TemplateResult {
  return html`<p class="mm-intro">
      At the start of each upkeep the player enters their available mana and gets a Boon. The
      further their deck and mana trail the table, the bigger the Boon. Set the turn order, then
      begin.
    </p>
    <ol class="mm-seats">
      ${game.seats.map(
        (deck, i) =>
          html`<li class="mm-seat">
            <span
              class="mm-seat-dot"
              style=${deck.color ? `background:${deck.color}` : nothing}
            ></span>
            <span class="mm-seat-name">
              <strong>${deck.player || deck.commander}</strong>
              <small>${`${deck.commander} · ${spark(deck.spark)}`}</small>
            </span>
            <button
              type="button"
              class="ghost mm-icon-btn"
              aria-label=${`Move ${deck.player || deck.commander} earlier`}
              ?disabled=${i === 0}
              @click=${() => a.move(i, -1)}
            >
              ↑
            </button>
            <button
              type="button"
              class="ghost mm-icon-btn"
              aria-label=${`Move ${deck.player || deck.commander} later`}
              ?disabled=${i === game.seats.length - 1}
              @click=${() => a.move(i, 1)}
            >
              ↓
            </button>
          </li>`,
      )}
    </ol>
    <button type="button" id="mmBeginBtn" class="mm-primary" @click=${a.begin}>
      Begin the Storm
    </button>`;
}

/** The mana stepper for the player whose upkeep is next. */
function manaStepper(label: string, s: ViewState, a: ViewActions): TemplateResult {
  const input = (e: Event): void => a.mana(Number((e.currentTarget as HTMLInputElement).value));
  return html`<label class="mm-label" for="mmManaInput">${label}</label>
    <div class="mm-stepper">
      <button
        type="button"
        class="ghost mm-step"
        aria-label="One less"
        @click=${() => a.mana(s.mana - 1)}
      >
        −
      </button>
      <input
        id="mmManaInput"
        class="mm-mana"
        type="number"
        inputmode="numeric"
        min="0"
        max="99"
        .value=${String(s.mana)}
        @change=${input}
      />
      <button
        type="button"
        class="ghost mm-step"
        aria-label="One more"
        @click=${() => a.mana(s.mana + 1)}
      >
        +
      </button>
    </div>`;
}

function upkeepView(
  game: MaelstromGame,
  seat: number,
  s: ViewState,
  a: ViewActions,
): TemplateResult {
  const deck = game.seats[seat];
  const others = game.seats
    .map((_, i) => i)
    .filter((i) => i !== seat && !game.out.includes(i))
    .map((i) => ({ name: seatLabel(game, i), mana: lastMana(game, i) }))
    .filter((o) => o.mana !== null);
  return html`<section class="mm-upkeep">
    <p class="mm-kicker">Upkeep</p>
    <h3 class="mm-player">${seatLabel(game, seat)}</h3>
    <p class="mm-deck">${`${deck.commander} · ${spark(deck.spark)}`}</p>
    ${manaStepper("Mana available at the start of your upkeep", s, a)}
    <p class="mm-others">
      ${
        others.length
          ? `At their last upkeep: ${others.map((o) => `${o.name} ${o.mana}`).join(" · ")}`
          : "No one else has entered mana yet, so only deck power counts this time."
      }
    </p>
    <button type="button" id="mmSummonBtn" class="mm-primary" @click=${a.summon}>
      Summon the Boon
    </button>
  </section>`;
}

function readingText(turn: Turn): string {
  const r = turn.reading;
  const mana = r.manaGap === null ? "no mana yet" : `mana gap ${r.manaGap} (+${r.manaPoints})`;
  const axis = r.weakestAxis ? ` · leaning to ${AXIS_LABEL[r.weakestAxis]} help` : "";
  return `Spark gap ${r.deckGap.toFixed(1)} (+${r.deckPoints}) · ${mana} → ${TIER_LABEL[r.tier]}${axis}`;
}

/** One gem on the crest per tier step: the tier reads at a glance, even in greyscale. */
const GEMS: Record<BoonTier, readonly number[]> = {
  lesser: [1],
  generous: [1, 2],
  extravagant: [1, 2, 3],
};
const gem = svg`<svg class="mm-gem" viewBox="0 0 12 14">
  <path class="mm-gem-body" d="M6 0 12 5 6 14 0 5Z" />
  <path class="mm-gem-facet" d="M6 0 9 5 6 14 3 5Z" />
  <path class="mm-gem-top" d="M0 5h12L9 2H3Z" />
</svg>`;

/** Decorative frame layers: Lesser is a plain verdant frame; Generous adds gilded corner studs and
 * a sheen; Extravagant adds crystal studs and drifting sparks around its storm ring. */
function frame(tier: BoonTier, nested: boolean): TemplateResult | typeof nothing {
  if (tier === "lesser") return html`<span class="mm-frame" aria-hidden="true"></span>`;
  return html`<span class="mm-frame" aria-hidden="true"></span>
    <span class="mm-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
    ${
      tier === "extravagant" && !nested
        ? html`<span class="mm-sparks" aria-hidden="true"
            ><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i
          ></span>`
        : nothing
    }`;
}

function boonCard(
  game: MaelstromGame,
  turn: Turn,
  drawn: DrawnBoon,
  nested = false,
): TemplateResult {
  const boon = boonById(drawn.id)!;
  const pace = boon.text.includes("Archmage") ? archmages(game, turn) : [];
  const dice = diceIn(boon.text);
  return html`<article
    class=${`mm-boon mm-tier-${boon.tier}${boon.mythic ? " mm-mythic" : ""}${nested ? " mm-nested" : ""}`}
  >
    ${frame(boon.tier, nested)}
    <header class="mm-crest">
      <span class="mm-gems" aria-hidden="true">${GEMS[boon.tier].map(() => gem)}</span>
      <p class="mm-boon-tier">
        ${`${TIER_LABEL[boon.tier]} Boon${boon.mythic ? " · Mythic" : ""}`}
      </p>
    </header>
    <h3 class="mm-boon-name">${boon.name}</h3>
    <p class="mm-boon-type">Triggered ability — Maelstrom Boon</p>
    ${dice.length ? html`<p class="mm-roll-call">${rollCall(dice)}</p>` : nothing}
    <p class="mm-boon-text">
      ${textParts(boon.text).map((part) =>
        typeof part === "string"
          ? part
          : html`<span class="mm-die" title=${`Your ${part.die} roll`}>${part.die}</span>`,
      )}
    </p>
    ${
      dice.length && boon.text.split("{d").length - 1 > dice.length
        ? html`<p class="mm-pace">Roll each die once and use that result everywhere it appears.</p>`
        : nothing
    }
    ${drawn.roll ? html`<p class="mm-pace">${`You rolled ${drawn.roll}.`}</p>` : nothing}
    ${
      pace.length
        ? html`<p class="mm-pace">
            ${pace.length > 1 ? `The Archmage: ${pace.join(" or ")}. You choose.` : `The Archmage: ${pace[0]}.`}
          </p>`
        : nothing
    }
    ${boon.mythic ? html`<p class="mm-uncounterable">This ability can't be countered.</p>` : nothing}
    ${
      drawn.extras?.length
        ? html`<p class="mm-extras-head">${drawn.chooseOne ? "Choose one:" : "You also get:"}</p>
            ${drawn.extras.map((extra) => boonCard(game, turn, extra, true))}`
        : nothing
    }
  </article>`;
}

function stackView(game: MaelstromGame, turn: Turn, s: ViewState, a: ViewActions): TemplateResult {
  const mythic = !!boonById(turn.boon.id)?.mythic;
  const awaiting = !!turn.boon.awaitingRoll;
  let d100 = 0;
  const settled = turn.outcome !== "stack";
  const who = seatLabel(game, turn.seat);
  return html`<section class=${`mm-stack mm-stack-${turn.outcome}`}>
    <p class="mm-kicker">
      ${settled ? `${who}'s turn · ${turn.mana} mana` : `${who}'s upkeep · ${turn.mana} mana`}
    </p>
    <p class="mm-reading">${readingText(turn)}</p>
    ${boonCard(game, turn, turn.boon)}
    ${
      awaiting
        ? html`<div class="mm-eye">
            <label class="mm-label" for="mmEyeInput">Your d100 roll (1–100)</label>
            <div class="mm-stepper">
              <input
                id="mmEyeInput"
                class="mm-mana"
                type="number"
                inputmode="numeric"
                min="1"
                max="100"
                @input=${(e: Event) => {
                  d100 = Number((e.currentTarget as HTMLInputElement).value);
                }}
              />
              <button
                type="button"
                id="mmEyeBtn"
                @click=${() => {
                  if (d100 >= 1 && d100 <= 100) a.eyeRoll(d100);
                }}
              >
                Draw
              </button>
            </div>
          </div>`
        : nothing
    }
    ${settled ? turnEnd(game, who, turn, s, a) : stackActions(turn, mythic, awaiting, a)}
  </section>`;
}

/** After the Boon settles, the player takes their turn. Ending it takes the next player's mana
 * and summons their Boon in the same tap. */
function turnEnd(
  game: MaelstromGame,
  who: string,
  turn: Turn,
  s: ViewState,
  a: ViewActions,
): TemplateResult {
  const next = nextSeat(game);
  const nextName = next === null ? "" : seatLabel(game, next);
  return html`<p class="mm-stack-note">
      ${
        turn.outcome === "countered"
          ? "The Boon was countered. Play your turn, then pass to the next player."
          : "The Boon resolved. Play your turn, then pass to the next player."
      }
    </p>
    ${
      next === null
        ? nothing
        : html`<div class="mm-pass">
            ${manaStepper(`${nextName}'s mana at the start of their upkeep`, s, a)}
            <button type="button" id="mmEndTurnBtn" class="mm-primary" @click=${a.passTurn}>
              ${`End ${who}'s turn · Summon ${nextName}'s Boon`}
            </button>
          </div>`
    }`;
}

function stackActions(
  turn: Turn,
  mythic: boolean,
  awaiting: boolean,
  a: ViewActions,
): TemplateResult {
  return html`<p class="mm-stack-note">
      ${
        mythic
          ? "The Boon is on the stack. When every player passes priority, it resolves."
          : "The Boon is on the stack. When every player passes priority, it resolves. Anything that counters an ability (like Stifle) can counter it."
      }
    </p>
    <div class="mm-actions">
      <button
        type="button"
        id="mmResolveBtn"
        class="mm-primary"
        ?disabled=${awaiting}
        @click=${() => a.settle("resolved")}
      >
        Resolve
      </button>
      ${
        mythic
          ? nothing
          : html`<button
              type="button"
              id="mmCounterBtn"
              class="ghost"
              @click=${() => a.settle("countered")}
            >
              Countered
            </button>`
      }
    </div>
    <button type="button" id="mmUndoBtn" class="ghost mm-small" @click=${a.undo}>
      Wrong mana? Take the Boon back
    </button>`;
}

export function maelstromView(game: MaelstromGame, s: ViewState, a: ViewActions): TemplateResult {
  const p = phase(game);
  const seat = activeSeat(game);
  const turn = lastTurn(game);
  let body: TemplateResult;
  if (p === "setup") body = setupView(game, a);
  else if ((p === "stack" || p === "turn") && turn) body = stackView(game, turn, s, a);
  else if (p === "upkeep" && seat !== null) body = upkeepView(game, seat, s, a);
  else body = html`<p class="mm-intro">The storm has passed: fewer than two players remain.</p>`;
  return html`<button class="tad-close" id="tadCloseBtn" @click=${a.close}>Close ×</button>
    <h2 class="mm-title">Mana Maelstrom</h2>
    <p class="mm-sub">${game.title || "This battle"}</p>
    ${turnTrackerView(game)} ${body}
    ${
      p === "setup"
        ? nothing
        : html`${tableView(game, a)} ${logView(game)}
            <button type="button" id="mmEndBtn" class="ghost mm-end" @click=${a.end}>
              ${s.confirmingEnd ? "Tap again to end the Storm" : "End the Storm"}
            </button>`
    }`;
}
