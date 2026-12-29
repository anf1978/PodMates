// The War of the Guilds dialog (a lazy chunk): owns the open game, saves it per tab, remembers the tasks dealt
// on this device and re-renders. Undo keeps the last few states in memory only.
import { render } from "../../ui/html";
import { closeTryADeckModal, openTadOverlay } from "../../ui/tad-modal";
import { tickClocks } from "../../ui/turn-tracker";
import { cryptoRng, type Rng } from "./deal";
import { report } from "./panels";
import * as rules from "./state";
import type { GuildGame, GuildSeat } from "./state";
import { deviceStore, forgetGame, rememberGame } from "../../services/saved-games";
import { keepAwake } from "../../services/wake-lock";
import { clearGame, loadGame, loadSeen, savedGame, saveGame, saveSeen } from "./storage";
import { guildsView, type ViewState } from "./view";
import type { GuildBattle } from "./index";

const UNDO_MAX = 40;
const CONFIRM_MS = 4000;

/** Opens the game saved on this device with the decks it was started with; false when it can't be read. */
export function resumeGuilds(key: string): boolean {
  const storage = deviceStore();
  const saved = savedGame(storage, key);
  const game = saved && loadGame(storage, key, saved.seats);
  if (!game) return false;
  openGuilds({ key, title: game.title, isHost: true }, game.seats);
  return true;
}

export interface GuildsOptions {
  rng?: Rng;
  /** The saved game and the tasks seen (this device); null keeps nothing. */
  storage?: Storage | null;
  seen?: Storage | null;
}

const dealtIn = (game: GuildGame): string[] => [
  ...game.log.map((e) => e.task),
  ...game.players.flatMap((p) => (p.task ? [p.task.id] : [])),
];

export function openGuilds(
  battle: GuildBattle,
  seats: readonly GuildSeat[],
  options: GuildsOptions = {},
): void {
  const rng = options.rng ?? cryptoRng;
  const storage = options.storage === undefined ? deviceStore() : options.storage;
  const seenStore = options.seen === undefined ? deviceStore() : options.seen;
  let game = loadGame(storage, battle.key, seats) ?? rules.newGame(battle.key, battle.title, seats);
  // This game's own tasks don't count as history.
  const current = new Set(dealtIn(game));
  const history = loadSeen(seenStore).filter((id) => !current.has(id));
  const past: GuildGame[] = [];
  const ui: ViewState = { open: null, confirming: null, used: null, canUndo: false, copied: false };
  let confirmTimer: ReturnType<typeof setTimeout> | undefined;
  const { modal } = openTadOverlay({ modalClass: "tad-modal wg-modal" });
  const letSleep = keepAwake();
  const clockTimer = setInterval(() => {
    if (modal.isConnected) tickClocks(modal);
    else stop();
  }, 1000);
  // A secret never stays open behind a locked screen or another app.
  const hide = (): void => {
    if (ui.open === null) return;
    ui.open = null;
    paint();
  };
  document.addEventListener("visibilitychange", hide);
  const stop = (): void => {
    letSleep();
    clearInterval(clockTimer);
    clearTimeout(confirmTimer);
    document.removeEventListener("visibilitychange", hide);
  };

  const show = (next: GuildGame): void => {
    const before = rules.phase(game);
    game = next;
    ui.open = null;
    ui.canUndo = past.length > 0;
    saveGame(storage, game);
    if (game.started) rememberGame({ kind: "guilds", key: game.key, title: game.title });
    paint();
    if (rules.phase(game) !== before) modal.scrollTo?.({ top: 0 });
  };
  const update = (next: GuildGame): void => {
    if (next === game) return;
    past.push(game);
    if (past.length > UNDO_MAX) past.shift();
    const known = new Set(dealtIn(game));
    const dealt = dealtIn(next).filter((id) => !known.has(id));
    // Undo takes a task out of the game's log; remembered here, it still won't be dealt again tonight.
    history.push(...dealt);
    saveSeen(seenStore, dealt);
    show(next);
  };
  /** True on the second tap; the first only changes the button's words. */
  const confirmed = (what: string): boolean => {
    clearTimeout(confirmTimer);
    if (ui.confirming === what) {
      ui.confirming = null;
      return true;
    }
    ui.confirming = what;
    paint();
    confirmTimer = setTimeout(() => {
      ui.confirming = null;
      paint();
    }, CONFIRM_MS);
    return false;
  };
  const close = (): void => {
    stop();
    closeTryADeckModal();
  };

  const paint = (): void => {
    if (!modal.isConnected) return;
    render(
      guildsView(game, ui, {
        close,
        move: (index, delta) => update(rules.moveSeat(game, index, delta)),
        pledge: (seat, guild) => update(rules.pledge(game, seat, guild)),
        start: () => update(rules.start(game)),
        begin: () => update(rules.beginTurn(game, rng, history)),
        readAloud: () => update(rules.readAloud(game)),
        claim: () => update(rules.claim(game)),
        dispute: () => update(rules.dispute(game)),
        agree: () => update(rules.agree(game, rng)),
        takeReward: (choice) => {
          const seat = rules.activeSeat(game);
          if (choice === "use" && game.reward && seat !== null)
            ui.used = { seat, boon: game.reward };
          update(rules.takeReward(game, choice));
        },
        change: () => update(rules.change(game, rng, history)),
        fail: () => update(rules.fail(game)),
        endTurn: () => {
          ui.used = null;
          update(rules.endTurn(game));
        },
        useBank: (seat) => {
          const boon = game.players[seat]?.bank;
          if (!boon || !confirmed(`bank-${seat}`)) return;
          ui.used = { seat, boon };
          update(rules.useBank(game, seat));
          modal.scrollTo?.({ top: 0 });
        },
        dismissUsed: () => {
          ui.used = null;
          paint();
        },
        toggleOut: (seat) => update(rules.toggleOut(game, seat, rng, history)),
        seal: (id) => {
          if (ui.open === id) return;
          ui.open = id;
          paint();
        },
        undo: () => {
          const last = past.pop();
          ui.used = null;
          if (last) show(last);
        },
        end: () => {
          if (confirmed("end")) update(rules.finish(game));
        },
        copyReport: () => {
          void navigator.clipboard?.writeText(report(game)).then(
            () => {
              ui.copied = true;
              paint();
            },
            () => undefined,
          );
        },
        leave: () => {
          clearGame(storage, game.key);
          forgetGame("guilds", game.key);
          close();
        },
      }),
      modal,
    );
    tickClocks(modal);
  };
  paint();
}
