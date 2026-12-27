// A player's turn in War of the Guilds: the Rumour to read aloud, the sealed task, claiming it in front of the
// table and taking the Boon. The buttons keep their places for every guild; only their words change.
import { guildBoonById, type GuildBoon } from "../../data/guilds/boons";
import { GUILDS, type GuildId } from "../../data/guilds/guilds";
import { html, nothing, type TemplateResult } from "../../ui/html";
import { lastTurnOf } from "../../services/table-turns";
import { sealedScroll } from "./seal";
import { sigil } from "./sigils";
import {
  heardRumours,
  rumour,
  rumoursDue,
  seatLabel,
  taskText,
  type GuildGame,
  type HeldTask,
  type Phase,
} from "./state";
import type { ViewActions, ViewState } from "./view";

/** "an Act" → "Act". */
export const taskNoun = (guild: GuildId): string => GUILDS[guild].task.replace(/^an? /, "");

const WHEN = {
  now: "Use it now",
  next: "At the start of your next turn",
  hold: "Secret: use it whenever you like",
} as const;

export function boonCard(boon: GuildBoon, kicker: string = WHEN[boon.when]): TemplateResult {
  return html`<article class="wg-boon">
    <p class="wg-kicker">${kicker}</p>
    <h4>${boon.name}</h4>
    <p>${boon.text}</p>
  </article>`;
}

function header(game: GuildGame, seat: number): TemplateResult {
  const player = game.players[seat]!;
  const guild = GUILDS[player.guild];
  return html`<header class="wg-turn-head">
    <span class="wg-badge">${sigil(player.guild)}</span>
    <div>
      <h3 class="wg-player">${seatLabel(game, seat)}</h3>
      <p class="wg-rank">
        ${`${guild.name} ${guild.ranks[player.level - 1]} · rank ${player.level} of 5`}
      </p>
    </div>
    <span class="wg-pips" aria-hidden="true">
      ${[1, 2, 3, 4, 5].map((n) => html`<i class=${n <= player.level ? "wg-pip-on" : ""}></i>`)}
    </span>
  </header>`;
}

function rumourView(game: GuildGame, seat: number, a: ViewActions): TemplateResult {
  const player = game.players[seat]!;
  const task = player.task as HeldTask;
  const n = rumoursDue(task);
  const noun = taskNoun(player.guild);
  const final = player.level === 5;
  return html`<section class="wg-rumour" aria-labelledby="wgReadAloud">
    ${
      final
        ? html`<p class="wg-final" role="status">
            ${`The final ${noun}. If ${seatLabel(game, seat)} completes it, they win the game.`}
          </p>`
        : nothing
    }
    <p class="wg-read" id="wgReadAloud">Read this aloud to the table</p>
    <blockquote class="wg-quote">${rumour(player.guild, task, n)}</blockquote>
    <p class="wg-note">
      ${n > 1 ? `You held your ${noun}, so word is getting out.` : `This is about your new ${noun}.`}
    </p>
    <button type="button" id="wgReadBtn" class="wg-primary" @click=${a.readAloud}>
      I've read it aloud
    </button>
  </section>`;
}

function taskPaper(game: GuildGame, seat: number): TemplateResult {
  const { guild, level, task } = game.players[seat]!;
  const held = task as HeldTask;
  return html`<p class="wg-kicker">
      ${level === 5 ? `The final ${taskNoun(guild)}` : `Your ${taskNoun(guild)}`}
    </p>
    <p class="wg-task">${taskText(game, held.id, held.rival)}</p>
    <p class="wg-note">All within one of your turns.</p>`;
}

function playView(game: GuildGame, seat: number, s: ViewState, a: ViewActions): TemplateResult {
  const player = game.players[seat]!;
  const guild = GUILDS[player.guild];
  const noun = taskNoun(player.guild);
  const turn = lastTurnOf(game);
  const arrived = (turn?.arrived ?? []).map(guildBoonById).filter((b) => !!b);
  const task = player.task;
  return html`${
    arrived.length
      ? html`<section class="wg-arrived">
          ${arrived.map((boon) => boonCard(boon, "Your Boon has arrived: use it now"))}
        </section>`
      : nothing
  }
  ${
    turn?.replaced
      ? html`<p class="wg-note" role="status">
          ${`Your last ${noun} became impossible, so here is another. It doesn't use up your change.`}
        </p>`
      : nothing
  }
  ${
    task
      ? html`${sealedScroll({
            guild: player.guild,
            id: "task",
            what: `your ${noun}`,
            open: s.open === "task",
            setOpen: (open) => a.seal(open ? "task" : null),
            content: () => taskPaper(game, seat),
          })}
          <details class="wg-heard">
            <summary>What the table has heard</summary>
            ${heardRumours(player).map((line) => html`<p>${line}</p>`)}
          </details>
          <button type="button" id="wgDoneBtn" class="wg-primary wg-done" @click=${a.claim}>
            <span>${guild.done}</span>
            <small>${player.level === 5 ? "I did it. I win." : "I did it"}</small>
          </button>
          <div class="wg-row">
            <button
              type="button"
              id="wgChangeBtn"
              class="ghost"
              ?disabled=${player.changed}
              @click=${a.change}
            >
              <span>${guild.change}</span>
              <small>${player.changed ? "Used at this rank" : "Change it, once per rank"}</small>
            </button>
            <button type="button" id="wgFailBtn" class="ghost" @click=${a.fail}>
              <span>${guild.failed}</span>
              <small>Give up, new one next turn</small>
            </button>
          </div>
          <button type="button" id="wgEndTurnBtn" class="ghost wg-wide" @click=${a.endTurn}>
            <span>${guild.hold}</span>
            <small>${`End my turn and hold the ${noun}`}</small>
          </button>`
      : html`<p class="wg-between">
            ${`Your next ${noun} arrives at the start of your next turn.`}
          </p>
          <button type="button" id="wgEndTurnBtn" class="wg-primary" @click=${a.endTurn}>
            End my turn
          </button>`
  }`;
}

function claimView(game: GuildGame, seat: number, a: ViewActions): TemplateResult {
  const player = game.players[seat]!;
  const task = player.task as HeldTask;
  const final = player.level === 5;
  return html`<section class="wg-claim">
    <p class="wg-stamp">${GUILDS[player.guild].done}</p>
    <p class="wg-read">Show this to the table</p>
    <p class="wg-task">${taskText(game, task.id, task.rival)}</p>
    <p class="wg-note">
      ${
        final
          ? `${seatLabel(game, seat)} says it's done. If the table agrees, the game is over.`
          : `${seatLabel(game, seat)} says it's done, all in this turn. Does the table agree?`
      }
    </p>
    <button type="button" id="wgAgreeBtn" class="wg-primary" @click=${a.agree}>
      ${final ? "The table agrees: end the war" : "The table agrees"}
    </button>
    <button type="button" id="wgDisputeBtn" class="ghost wg-wide" @click=${a.dispute}>
      Not done yet
    </button>
  </section>`;
}

function rewardView(game: GuildGame, seat: number, s: ViewState, a: ViewActions): TemplateResult {
  const player = game.players[seat]!;
  const guild = GUILDS[player.guild];
  const boon = guildBoonById(game.reward ?? "")!;
  const promoted = html`<p class="wg-promoted" role="status">
    ${`${seatLabel(game, seat)} is now ${guild.name} ${guild.ranks[player.level - 1]}, rank ${player.level} of 5.`}
  </p>`;
  if (boon.when !== "hold")
    return html`<section class="wg-reward">
      ${promoted} ${boonCard(boon)}
      <button type="button" id="wgTakeBtn" class="wg-primary" @click=${() => a.takeReward(false)}>
        ${boon.when === "now" ? "Used it" : "Send it to my next turn"}
      </button>
    </section>`;
  const scroll = (id: string, card: GuildBoon, what: string): TemplateResult =>
    sealedScroll({
      guild: player.guild,
      id,
      what,
      open: s.open === id,
      setOpen: (open) => a.seal(open ? id : null),
      content: () => boonCard(card),
    });
  const old = player.bank ? guildBoonById(player.bank) : undefined;
  return html`<section class="wg-reward">
    ${promoted} ${scroll("new", boon, "your secret Boon")}
    ${
      old
        ? html`<p class="wg-note">
              ${`${guild.bank} holds one Boon. Keep one and give up the other.`}
            </p>
            ${scroll("old", old, "the Boon you already have")}
            <div class="wg-row">
              <button type="button" id="wgTakeBtn" @click=${() => a.takeReward(false)}>
                Keep the new one
              </button>
              <button type="button" id="wgKeepBtn" @click=${() => a.takeReward(true)}>
                Keep the old one
              </button>
            </div>`
        : html`<button
            type="button"
            id="wgTakeBtn"
            class="wg-primary"
            @click=${() => a.takeReward(false)}
          >
            ${`Bank it · ${guild.bank}`}
          </button>`
    }
  </section>`;
}

export function turnView(
  game: GuildGame,
  seat: number,
  phase: Phase,
  s: ViewState,
  a: ViewActions,
): TemplateResult {
  const stage =
    phase === "rumour"
      ? rumourView(game, seat, a)
      : phase === "claim"
        ? claimView(game, seat, a)
        : phase === "reward"
          ? rewardView(game, seat, s, a)
          : playView(game, seat, s, a);
  return html`<section class="wg-turn">${header(game, seat)} ${stage}</section>`;
}
