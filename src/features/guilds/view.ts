// War of the Guilds templates: the frame, setup and the hand-over between players. The turn itself is in
// turn-view.ts, the table and the end of the game in panels.ts. All player and deck text is escaped by lit.
import { avatarAndName } from "../../ui/avatar";
import { artCredits, deckThumb } from "../../ui/deck-art";
import { GUILDS, type GuildId } from "../../data/guilds/guilds";
import { html, nothing, type TemplateResult } from "../../ui/html";
import { trackerView } from "../../ui/turn-tracker";
import { gameTimeOf, progressOf, roundOf, turnTimeOf } from "../../services/table-turns";
import { overView, tableView, usedView } from "./panels";
import { artDefs, badge, crest } from "./art";
import {
  activeSeat,
  phase,
  seatLabel,
  type GuildGame,
  type Phase,
  type RewardChoice,
} from "./state";
import { guildsFor } from "./traits";
import { boonRules, turnView } from "./turn-view";

export interface ViewActions {
  close(): void;
  move(index: number, delta: -1 | 1): void;
  pledge(seat: number, guild: GuildId): void;
  start(): void;
  begin(): void;
  readAloud(): void;
  claim(): void;
  dispute(): void;
  agree(): void;
  takeReward(choice?: RewardChoice): void;
  change(): void;
  fail(): void;
  endTurn(): void;
  useBank(seat: number): void;
  dismissUsed(): void;
  toggleOut(seat: number): void;
  /** Opens or closes a sealed scroll. */
  seal(id: string | null): void;
  undo(): void;
  end(): void;
  copyReport(): void;
  leave(): void;
}

export interface ViewState {
  /** The scroll being held open. */
  open: string | null;
  /** A tap that needs a second one: "end", or "bank-2" for seat 2's banked Boon. */
  confirming: string | null;
  /** A banked Boon just used, shown to the table. */
  used: { seat: number; boon: string } | null;
  canUndo: boolean;
  copied: boolean;
}

function setupView(game: GuildGame, a: ViewActions): TemplateResult {
  return html`<p class="wg-intro">
      Every deck pledges to a guild in its colours. On your turn the guild gives you a secret task.
      Complete it for a Boon and a promotion. Complete one at the fifth rank and
      <strong>you win the game</strong>. Set the turn order, choose your guilds, then begin.
    </p>
    <ol class="wg-seats">
      ${game.seats.map((deck, i) => {
        const mine = game.players[i]!.guild;
        const options = guildsFor(deck.colors);
        const who = deck.player || deck.commander;
        const owner = deck.player ? { uid: deck.uid, name: deck.player, color: deck.color } : null;
        return html`<li class=${`wg-seat wg-g-${mine}`}>
          ${deckThumb(deck.commander, owner)}
          <div class="wg-seat-main">
            <strong>${who}</strong>
            <small>${deck.commander}</small>
            ${
              options.length > 1
                ? html`<select
                    class="wg-pledge"
                    aria-label=${`${who}'s guild`}
                    .value=${mine}
                    @change=${(e: Event) =>
                      a.pledge(i, (e.currentTarget as HTMLSelectElement).value as GuildId)}
                  >
                    ${options.map(
                      (id) =>
                        html`<option value=${id} ?selected=${id === mine}>
                          ${GUILDS[id].name}
                        </option>`,
                    )}
                  </select>`
                : html`<span class="wg-pledged">${GUILDS[mine].name}</span>`
            }
          </div>
          <button
            type="button"
            class="ghost wg-icon-btn"
            aria-label=${`Move ${who} earlier`}
            ?disabled=${i === 0}
            @click=${() => a.move(i, -1)}
          >
            ↑
          </button>
          <button
            type="button"
            class="ghost wg-icon-btn"
            aria-label=${`Move ${who} later`}
            ?disabled=${i === game.seats.length - 1}
            @click=${() => a.move(i, 1)}
          >
            ↓
          </button>
          <div class="wg-seat-word">
            <span class="wg-badge">${badge(mine)}</span>
            <p class="wg-motto">${`“${GUILDS[mine].motto}”`}</p>
          </div>
        </li>`;
      })}
    </ol>
    ${artCredits()}
    <button type="button" id="wgBeginBtn" class="wg-primary" @click=${a.start}>
      Begin the war
    </button>`;
}

function handoverView(game: GuildGame, seat: number, a: ViewActions): TemplateResult {
  const player = game.players[seat]!;
  const guild = GUILDS[player.guild];
  return html`<section class="wg-handover">
    <span class="wg-crest">${crest(player.guild)}</span>
    <p class="wg-kicker">Pass the phone to</p>
    <h3 class="wg-player">${avatarAndName(game.seats[seat]?.uid, seatLabel(game, seat), "m")}</h3>
    <p class="wg-rank">
      ${`${guild.name} ${guild.ranks[player.level - 1]} · rank ${player.level} of 5`}
    </p>
    <button type="button" id="wgTurnBtn" class="wg-primary" @click=${a.begin}>
      ${`I'm ${seatLabel(game, seat)}. Start my turn`}
    </button>
  </section>`;
}

const help = html`<details class="wg-help">
  <summary>How it works</summary>
  <ul>
    <li>
      Do everything your task asks within one of your own turns. Prepare for as long as you like.
    </li>
    <li>You can hold a task between turns, for as many turns as you like.</li>
    <li>
      At rank five, read the Rumour about your task aloud first. It's the table's one chance to stop
      you.
    </li>
    <li>A wax seal hides a task. A gold gem hides a Boon.</li>
    <li>
      You may swap a task once per rank, and for free once you have held it for three turns. Failing
      one costs nothing: another comes next turn.
    </li>
    <li>You can use a secret Boon at once or save it. You can save only one.</li>
    <li>
      Extra turns don't count: finish them before you end your turn here, and complete nothing in
      them.
    </li>
    <li>If players leave and a task becomes impossible, it is replaced for free.</li>
  </ul>
  <h4>What is a Boon?</h4>
  ${boonRules}
</details>`;

function trackerOf(game: GuildGame, p: Phase): TemplateResult {
  const over = p === "over";
  const turn = over ? (game.turns.at(-1)?.round ?? 1) : roundOf(game);
  return trackerView({
    turn,
    over,
    gameTime: gameTimeOf(game),
    pips: progressOf(game, turn, over ? null : activeSeat(game)).map(({ seat, mark }) => ({
      name: seatLabel(game, seat),
      uid: game.seats[seat]?.uid,
      mark,
      time: turnTimeOf(game, seat),
    })),
  });
}

export function guildsView(game: GuildGame, s: ViewState, a: ViewActions): TemplateResult {
  const p = phase(game);
  const seat = p === "over" ? (game.winner?.seat ?? null) : activeSeat(game);
  const guild = p === "setup" || seat === null ? null : game.players[seat]!.guild;
  let body: TemplateResult;
  if (p === "setup") body = setupView(game, a);
  else if (p === "over") body = overView(game, s, a);
  else if (p === "handover") body = handoverView(game, seat as number, a);
  else body = turnView(game, seat as number, p, s, a);
  return html`<div class=${`wg-game${guild ? ` wg-g-${guild}` : ""}`}>
    ${artDefs()}
    <button class="tad-close" id="tadCloseBtn" @click=${a.close}>Close ×</button>
    <h2 class="wg-title">War of the Guilds</h2>
    <p class="wg-sub">${game.title || "This battle"}</p>
    ${p === "setup" ? nothing : trackerOf(game, p)} ${p === "over" ? nothing : usedView(game, s, a)}
    ${body}
    ${
      p === "setup"
        ? help
        : p === "over"
          ? nothing
          : html`${tableView(game, s, a)} ${help}
              <div class="wg-foot">
                <button
                  type="button"
                  id="wgUndoBtn"
                  class="ghost wg-small"
                  ?disabled=${!s.canUndo}
                  @click=${a.undo}
                >
                  Undo
                </button>
                <button type="button" id="wgEndBtn" class="ghost wg-small" @click=${a.end}>
                  ${s.confirming === "end" ? "Tap again to end the war" : "End the war"}
                </button>
              </div>`
    }
  </div>`;
}
