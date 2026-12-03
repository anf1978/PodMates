// The Mana Maelstrom dialog (a lazy chunk): owns the open game, saves it per tab and re-renders.
import { render } from "../../ui/html";
import { closeTryADeckModal, openTadOverlay } from "../../ui/tad-modal";
import { cryptoRng, type Rng } from "./dice";
import {
  activeSeat,
  clearGame,
  endTurn,
  enterEyeRoll,
  lastMana,
  loadGame,
  MANA_MAX,
  moveSeat,
  newGame,
  phase,
  saveGame,
  settle,
  start,
  summon,
  toggleOut,
  undo,
  type MaelstromDeck,
  type MaelstromGame,
} from "./state";
import { maelstromView, type ViewState } from "./view";
import type { MaelstromBattle } from "./index";

function sessionStore(): Storage | null {
  try {
    return sessionStorage;
  } catch {
    return null;
  }
}

export function openMaelstrom(
  battle: MaelstromBattle,
  decks: readonly MaelstromDeck[],
  options: { rng?: Rng; storage?: Storage | null } = {},
): void {
  const rng = options.rng ?? cryptoRng;
  const storage = options.storage === undefined ? sessionStore() : options.storage;
  let game: MaelstromGame =
    loadGame(storage, battle.key, decks) ?? newGame(battle.key, battle.title, decks);
  const ui: ViewState = { mana: 0, natural20: false, confirmingEnd: false };
  let endTimer: ReturnType<typeof setTimeout> | undefined;
  const { modal } = openTadOverlay({ modalClass: "tad-modal mm-modal" });

  const defaultMana = (): number => {
    const seat = activeSeat(game);
    return seat === null ? 0 : (lastMana(game, seat) ?? 0);
  };
  const update = (next: MaelstromGame): void => {
    const before = activeSeat(game);
    const turnsBefore = game.turns.length;
    game = next;
    saveGame(storage, game);
    if (activeSeat(game) !== before || game.turns.length !== turnsBefore) {
      ui.mana = defaultMana();
      ui.natural20 = false;
    }
    paint();
  };
  const close = (): void => {
    clearTimeout(endTimer);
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
        surge: (natural20) => {
          ui.natural20 = natural20;
          paint();
        },
        summon: () => update(summon(game, ui.mana, ui.natural20, rng)),
        eyeRoll: (d100) => update(enterEyeRoll(game, d100, rng)),
        settle: (outcome) => update(settle(game, outcome)),
        undo: () => {
          const last = game.turns[game.turns.length - 1];
          update(undo(game));
          if (last && phase(game) === "upkeep") {
            ui.mana = last.mana;
            ui.natural20 = last.surge === 20;
            paint();
          }
        },
        endTurn: () => update(endTurn(game)),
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
          close();
        },
      }),
      modal,
    );
  };
  ui.mana = defaultMana();
  paint();
}
