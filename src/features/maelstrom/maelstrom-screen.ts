// The Mana Maelstrom dialog (a lazy chunk): owns the open game, saves it on this device and re-renders.
import { render } from "../../ui/html";
import { closeTryADeckModal, openTadOverlay } from "../../ui/tad-modal";
import { deviceStore, forgetGame, rememberGame } from "../../services/saved-games";
import { keepAwake } from "../../services/wake-lock";
import { cryptoRng, type Rng } from "./dice";
import {
  clearGame,
  enterEyeRoll,
  lastMana,
  loadGame,
  MANA_MAX,
  moveSeat,
  newGame,
  nextSeat,
  passTurn,
  phase,
  saveGame,
  savedGame,
  start,
  summon,
  toggleOut,
  undo,
  type MaelstromDeck,
  type MaelstromGame,
} from "./state";
import { tickClocks } from "./turn-tracker";
import { maelstromView, type ViewState } from "./view";
import type { MaelstromBattle } from "./index";

/** Opens the game saved on this device with the decks it was started with; false when it can't be read. */
export function resumeMaelstrom(key: string): boolean {
  const storage = deviceStore();
  const saved = savedGame(storage, key);
  const game = saved && loadGame(storage, key, saved.seats);
  if (!game) return false;
  openMaelstrom({ key, title: game.title, isHost: true }, game.seats);
  return true;
}

export function openMaelstrom(
  battle: MaelstromBattle,
  decks: readonly MaelstromDeck[],
  options: { rng?: Rng; storage?: Storage | null } = {},
): void {
  const rng = options.rng ?? cryptoRng;
  const storage = options.storage === undefined ? deviceStore() : options.storage;
  let game: MaelstromGame =
    loadGame(storage, battle.key, decks) ?? newGame(battle.key, battle.title, decks);
  const ui: ViewState = { mana: 0, confirmingEnd: false };
  let endTimer: ReturnType<typeof setTimeout> | undefined;
  const { modal } = openTadOverlay({ modalClass: "tad-modal mm-modal" });
  const letSleep = keepAwake();
  // The turn clocks count every second while the game is open.
  const clockTimer = setInterval(() => {
    if (modal.isConnected) tickClocks(modal);
    else {
      clearInterval(clockTimer);
      letSleep();
    }
  }, 1000);

  // The mana stepper starts at what the next player entered at their last upkeep.
  const defaultMana = (): number => {
    const seat = nextSeat(game);
    return seat === null ? 0 : (lastMana(game, seat) ?? 0);
  };
  const update = (next: MaelstromGame): void => {
    const before = nextSeat(game);
    const turnsBefore = game.turns.length;
    game = next;
    saveGame(storage, game);
    if (game.started) rememberGame({ kind: "maelstrom", key: game.key, title: game.title });
    if (nextSeat(game) !== before || game.turns.length !== turnsBefore) ui.mana = defaultMana();
    paint();
  };
  const close = (): void => {
    clearTimeout(endTimer);
    clearInterval(clockTimer);
    letSleep();
    closeTryADeckModal();
  };
  const paint = (): void => {
    if (!modal.isConnected) return;
    render(
      maelstromView(game, ui, {
        close,
        move: (index, delta) => update(moveSeat(game, index, delta)),
        begin: () => update(start(game)),
        mana: (value) => {
          ui.mana = Math.max(0, Math.min(MANA_MAX, Math.round(value) || 0));
          paint();
        },
        summon: () => update(summon(game, ui.mana, rng)),
        eyeRoll: (d100) => update(enterEyeRoll(game, d100, rng)),
        undo: () => {
          const last = game.turns[game.turns.length - 1];
          update(undo(game));
          if (last && phase(game) === "upkeep") {
            ui.mana = last.mana;
            paint();
          }
        },
        passTurn: () => update(passTurn(game, ui.mana, rng)),
        toggleOut: (seat) => update(toggleOut(game, seat)),
        end: () => {
          if (!ui.confirmingEnd) {
            ui.confirmingEnd = true;
            paint();
            endTimer = setTimeout(() => {
              ui.confirmingEnd = false;
              paint();
            }, 4000);
            return;
          }
          clearGame(storage, game.key);
          forgetGame("maelstrom", game.key);
          close();
        },
      }),
      modal,
    );
    tickClocks(modal);
  };
  ui.mana = defaultMana();
  paint();
}
