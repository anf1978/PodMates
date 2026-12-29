// Table mode's public API: one phone in the middle of the table shows whose turn it is and the clocks, and ends
// the battle. Owns the open game, saves it on this device and re-renders.
import { html, nothing, render } from "../../ui/html";
import { closeTryADeckModal, openTadOverlay } from "../../ui/tad-modal";
import { tickClocks } from "../../ui/turn-tracker";
import { deviceStore, rememberGame } from "../../services/saved-games";
import type { GameLength } from "../../services/table-turns";
import { keepAwake } from "../../services/wake-lock";
import {
  begin,
  endTurn,
  hasStarted,
  gameLength,
  loadGame,
  newGame,
  saveGame,
  savedGame,
  toggleOut,
  undo,
  type TableGame,
  type TableStart,
} from "./state";
import { tableModeView, type TableUi } from "./view";
export type { TableSeat, TableStart } from "./state";

/** The table says the battle is over; `back` returns to the game as it was. */
export type TableOver = (battle: unknown, length: GameLength, back: () => void) => void;

export function openTableMode(from: TableStart, over: TableOver): void {
  const storage = deviceStore();
  let game: TableGame = loadGame(storage, from) ?? newGame(from);
  // Reopened after the results were charted again: log against the battle as it stands now.
  game = { ...game, battle: from.battle };
  const ui: TableUi = { order: [], choosingOut: false };
  const stop = (): void => {
    clearInterval(timer);
    letSleep();
  };
  const close = (): void => {
    stop();
    closeTryADeckModal();
  };
  const { modal } = openTadOverlay({ modalClass: "tad-modal tm-modal", onDismiss: close });
  const letSleep = keepAwake();
  const timer = setInterval(() => {
    if (modal.isConnected) tickClocks(modal);
    else stop();
  }, 1000);
  const update = (next: TableGame): void => {
    game = next;
    if (hasStarted(game)) {
      saveGame(storage, game);
      rememberGame({ kind: "table", key: game.key, title: game.title });
    }
    paint();
  };
  const paint = (): void => {
    if (!modal.isConnected) return;
    render(
      tableModeView(game, ui, {
        close,
        tapOrder: (seat) => {
          if (ui.order.includes(seat)) return;
          ui.order = [...ui.order, seat];
          // Only one player left to place: they go last.
          const rest = game.seats.map((_, i) => i).filter((i) => !ui.order.includes(i));
          if (rest.length === 1) ui.order = [...ui.order, ...rest];
          paint();
        },
        resetOrder: () => {
          ui.order = [];
          paint();
        },
        begin: () => update(begin(game, ui.order)),
        endTurn: () => update(endTurn(game)),
        undo: () => update(undo(game)),
        toggleOut: (seat) => update(toggleOut(game, seat)),
        chooseOut: (open) => {
          ui.choosingOut = open;
          paint();
        },
        over: () => {
          close();
          over(game.battle, gameLength(game), () => openTableMode(game, over));
        },
      }),
      modal,
    );
    tickClocks(modal);
  };
  paint();
}

/** Reopens a game saved on this device; false when it is gone or can't be read. */
export function resumeTableMode(key: string, over: TableOver): boolean {
  const game = savedGame(deviceStore(), key);
  if (!game) return false;
  openTableMode(game, over);
  return true;
}

/** Renders the launch button into `host`; call the returned function whenever the battle changes. */
export function mountLaunch(
  host: HTMLElement,
  ports: { table(): TableStart | null; open(from: TableStart): void },
): () => void {
  const refresh = (): void => {
    const from = ports.table();
    render(
      from && from.seats.length >= 2
        ? html`<div class="panel tm-launch">
            <button
              type="button"
              id="tableModeBtn"
              class="tm-main"
              @click=${() => {
                const now = ports.table();
                if (now) ports.open(now);
              }}
            >
              Start table mode
            </button>
            <p class="tm-soft">
              Put one phone in the middle: whose turn it is, the game turn and everyone's clock.
            </p>
          </div>`
        : nothing,
      host,
    );
  };
  refresh();
  return refresh;
}
