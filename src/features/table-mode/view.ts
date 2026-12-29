// Table mode's screen, read from across a table: the player whose turn it is over their commander's art, their
// clock, everyone's time, and one big button. Before that, the turn order: tap the players as they will play.
import { playerAvatar } from "../../ui/avatar";
import { artCredits, commanderColors, deckArt, deckVars } from "../../ui/deck-art";
import { html, nothing, styleMap, type TemplateResult } from "../../ui/html";
import { landBackdrop } from "../../ui/land-backdrop";
import { clockView } from "../../ui/turn-tracker";
import { gameTimeOf, lastTurnOf, liveSeats, turnTimeOf } from "../../services/table-turns";
import { activeSeat, canUndo, gameTurn, hasStarted, seatLabel, type TableGame } from "./state";

export interface TableUi {
  /** Before the game: the players tapped so far, in turn order. */
  order: number[];
  /** The Player out list is showing. */
  choosingOut: boolean;
}

export interface TableActions {
  close(): void;
  tapOrder(seat: number): void;
  resetOrder(): void;
  begin(): void;
  endTurn(): void;
  undo(): void;
  toggleOut(seat: number): void;
  chooseOut(open: boolean): void;
  over(): void;
}

function orderView(game: TableGame, { order }: TableUi, actions: TableActions): TemplateResult {
  const ready = order.length === game.seats.length;
  return html`<div class="tm-order">
    <div>
      <h2 class="tm-title">Who goes first?</h2>
      <p class="tm-soft">Tap the players in turn order, going round the table.</p>
    </div>
    <div class="tm-seats">
      ${game.seats.map((seat, i) => {
        const place = order.indexOf(i) + 1;
        return html`<button
          type="button"
          class="ghost tm-seat"
          data-order-seat=${i}
          aria-pressed=${place ? "true" : "false"}
          ?disabled=${place > 0}
          @click=${() => actions.tapOrder(i)}
        >
          ${playerAvatar(seat.uid, seatLabel(seat), "m")}
          <span class="tm-seat-text"
            ><b>${seatLabel(seat)}</b
            >${seat.player ? html`<span>${seat.commander || seat.name}</span>` : nothing}</span
          >
          <span class="tm-place">${place || ""}</span>
        </button>`;
      })}
    </div>
    <button
      type="button"
      id="tmBeginBtn"
      class="tm-main"
      ?disabled=${!ready}
      @click=${actions.begin}
    >
      Start the game
    </button>
    ${order.length ? html`<button type="button" id="tmResetBtn" class="ghost" @click=${actions.resetOrder}>Choose again</button>` : nothing}
  </div>`;
}

function outView(game: TableGame, actions: TableActions): TemplateResult {
  return html`<div class="tm-order">
    <div>
      <h2 class="tm-title">Who is out?</h2>
      <p class="tm-soft">They are skipped from now on. Tap again to bring someone back.</p>
    </div>
    <div class="tm-seats">
      ${game.seats.map((seat, i) => {
        const out = game.out.includes(i);
        return html`<button
          type="button"
          class="ghost tm-seat"
          data-out-seat=${i}
          aria-pressed=${out ? "true" : "false"}
          @click=${() => actions.toggleOut(i)}
        >
          ${playerAvatar(seat.uid, seatLabel(seat), "m")}
          <span class="tm-seat-text"><b>${seatLabel(seat)}</b></span>
          <span class="tm-place">${out ? "Out" : "In"}</span>
        </button>`;
      })}
    </div>
    <button
      type="button"
      id="tmOutDoneBtn"
      class="tm-main"
      @click=${() => actions.chooseOut(false)}
    >
      Back to the game
    </button>
  </div>`;
}

function turnView(game: TableGame, actions: TableActions): TemplateResult {
  const active = activeSeat(game);
  const shown = active ?? liveSeats(game)[0] ?? 0;
  const seat = game.seats[shown];
  const since = lastTurnOf(game)?.startedAt ?? null;
  return html`<div class="tm-now" style=${styleMap(deckVars(seat.commander))}>
      ${deckArt(seat.commander)}
      <div class="tm-now-text">
        <p class="tm-who" role="status">
          ${active === null ? `Only ${seatLabel(seat)} is left` : `${seatLabel(seat)}'s turn`}
        </p>
        ${seat.player ? html`<p class="tm-commander">${seat.commander || seat.name}</p>` : nothing}
        ${active === null ? nothing : html`<p class="tm-clock">${clockView({ spent: 0, since })}</p>`}
      </div>
    </div>
    <ol class="tm-players">
      ${game.seats.map((s, i) => {
        const out = game.out.includes(i);
        return html`<li class=${`${i === active ? "tm-on" : ""}${out ? "tm-out" : ""}`}>
          ${playerAvatar(s.uid, seatLabel(s))}
          <b>${seatLabel(s)}</b>
          ${out ? html`<span>Out</span>` : clockView(turnTimeOf(game, i))}
        </li>`;
      })}
    </ol>
    ${
      active === null
        ? html`<button type="button" id="tmOverBtn" class="tm-main" @click=${actions.over}>
            Battle over
          </button>`
        : html`<button type="button" id="tmEndTurnBtn" class="tm-main" @click=${actions.endTurn}>
            End turn
          </button>`
    }
    <div class="tm-more">
      ${canUndo(game) ? html`<button type="button" id="tmUndoBtn" class="ghost" @click=${actions.undo}>Undo</button>` : nothing}
      <button type="button" id="tmOutBtn" class="ghost" @click=${() => actions.chooseOut(true)}>
        Player out
      </button>
      ${active === null ? nothing : html`<button type="button" id="tmOverBtn" class="ghost" @click=${actions.over}>Battle over</button>`}
    </div>`;
}

export function tableModeView(game: TableGame, ui: TableUi, actions: TableActions): TemplateResult {
  const started = hasStarted(game);
  const upNow = game.seats[activeSeat(game) ?? liveSeats(game)[0] ?? 0]!;
  return html`${landBackdrop(started ? commanderColors([upNow.commander]) : null)}
    <div class="tm-top">
      ${
        started
          ? html`<span class="tm-turn">${`Game turn ${gameTurn(game)}`}</span>
              <span class="tm-soft">Game time ${clockView(gameTimeOf(game))}</span>`
          : html`<span class="tm-turn">Table mode</span>`
      }
      <button class="tad-close" id="tadCloseBtn" @click=${actions.close}>Close ×</button>
    </div>
    ${!started ? orderView(game, ui, actions) : ui.choosingOut ? outView(game, actions) : turnView(game, actions)}
    ${started ? nothing : artCredits()}`;
}
