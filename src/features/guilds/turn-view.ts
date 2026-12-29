// A player's turn in War of the Guilds: the final task's Rumour, the sealed task, claiming it in front of the
// table and taking the Boon. The buttons keep their places for every guild; only their words change.
import { avatarAndName } from "../../ui/avatar";
import { guildBoonById, type GuildBoon } from "../../data/guilds/boons";
import { GUILDS, type GuildId } from "../../data/guilds/guilds";
import { html, nothing, type TemplateResult } from "../../ui/html";
import { lastTurnOf } from "../../services/table-turns";
import { casket, sealedScroll } from "./seal";
import { badge, boonGem } from "./art";
import { actIcon } from "./icons";
import {
  FREE_SWAP_AFTER,
  freeSwap,
  rumourOf,
  seatLabel,
  taskText,
  type GuildGame,
  type HeldTask,
  type Phase,
  type PlayerState,
} from "./state";
import type { ViewActions, ViewState } from "./view";

/** "an Act" → "Act". */
export const taskNoun = (guild: GuildId): string => GUILDS[guild].task.replace(/^an? /, "");

const WHEN = {
  now: "Use it now",
  next: "At the start of your next turn",
  hold: "Secret: use it now or save it",
} as const;

export function boonCard(boon: GuildBoon, kicker: string = WHEN[boon.when]): TemplateResult {
  return html`<article class="wg-boon">
    <p class="wg-kicker">${boonGem()}<b>Boon</b> ${kicker}</p>
    <h4>${boon.name}</h4>
    <p>${boon.text}</p>
  </article>`;
}

/** What a Boon is in the rules of Magic. */
export const boonRules = html`<ul>
  <li>
    A Boon is a <strong>triggered ability</strong> you control. When you use it, it goes on the
    stack and everyone may respond.
  </li>
  <li>
    It isn't a spell or a card: a card that counters only spells can't stop it, but one that
    counters abilities can.
  </li>
  <li>
    Choose its targets as it goes on the stack. It is colourless and has no permanent as its source.
  </li>
  <li>
    Use a “Use it now” Boon as soon as you get it, and a “next turn” Boon in your upkeep. Use a
    secret Boon whenever you could cast an instant, on anyone's turn.
  </li>
</ul>`;

const boonHelp = html`<details class="wg-help" id="wgBoonRules">
  <summary>What is a Boon?</summary>
  ${boonRules}
</details>`;

/** The Boon a player saved: theirs to read again, or to use. */
function savedBoon(
  player: PlayerState,
  seat: number,
  s: ViewState,
  a: ViewActions,
): TemplateResult {
  const boon = guildBoonById(player.bank ?? "")!;
  return html`<details class="wg-help wg-saved">
    <summary>${boonGem()} Your saved Boon</summary>
    ${casket({
      guild: player.guild,
      id: "bank",
      title: GUILDS[player.guild].bank,
      what: "your saved Boon",
      open: s.open === "bank",
      setOpen: (open) => a.seal(open ? "bank" : null),
      content: () => boonCard(boon),
    })}
    <button type="button" id="wgUseSavedBtn" class="wg-wide" @click=${() => a.useBank(seat)}>
      ${s.confirming === `bank-${seat}` ? "Tap again to reveal and use it" : "Use it now"}
    </button>
  </details>`;
}

function header(game: GuildGame, seat: number): TemplateResult {
  const player = game.players[seat]!;
  const guild = GUILDS[player.guild];
  return html`<header class="wg-turn-head">
    <span class="wg-badge">${badge(player.guild)}</span>
    <div>
      <h3 class="wg-player">${avatarAndName(game.seats[seat]?.uid, seatLabel(game, seat), "m")}</h3>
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
  const noun = taskNoun(player.guild);
  return html`<section class="wg-rumour" aria-labelledby="wgReadAloud">
    <p class="wg-final" role="status">
      ${`The final ${noun}. If ${seatLabel(game, seat)} completes it, they win the game.`}
    </p>
    <p class="wg-read" id="wgReadAloud">Read this aloud to the table</p>
    <blockquote class="wg-quote">${rumourOf(player)}</blockquote>
    <p class="wg-note">It's true, and it's the only warning the table gets.</p>
    <button type="button" id="wgReadBtn" class="wg-primary" @click=${a.readAloud}>
      I've read it aloud
    </button>
  </section>`;
}

function taskPaper(game: GuildGame, seat: number): TemplateResult {
  const held = game.players[seat]!.task as HeldTask;
  return html`<p class="wg-task">${taskText(game, held.id, held.rival)}</p>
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
          ${arrived.map((boon) => boonCard(boon, "It has arrived: use it now"))}
        </section>`
      : nothing
  }
  ${
    turn?.replaced
      ? html`<p class="wg-note" role="status">
          ${`Your last ${noun} became impossible, so here is another. It doesn't use up your swap.`}
        </p>`
      : nothing
  }
  ${
    task && turn?.swapped
      ? html`<p class="wg-note wg-news" role="status">
          ${`Swapped: a new ${noun} is under the seal. The old one won't come back this game.`}
        </p>`
      : task && freeSwap(player)
        ? html`<p class="wg-note wg-news" role="status">
            ${`You've held this ${noun} for ${task.turns} turns. You can swap it for free now, without using up your swap.`}
          </p>`
        : task?.turns
          ? html`<p class="wg-note wg-news">${`You kept this ${noun} from your last turn.`}</p>`
          : nothing
  }
  ${
    task
      ? html`${sealedScroll({
            guild: player.guild,
            id: "task",
            title: player.level === 5 ? `Your final ${noun}` : `Your ${noun}`,
            what: `your ${noun}`,
            open: s.open === "task",
            setOpen: (open) => a.seal(open ? "task" : null),
            content: () => taskPaper(game, seat),
          })}
          <button type="button" id="wgDoneBtn" class="wg-primary wg-done" @click=${a.claim}>
            <span>${actIcon("done")}${guild.done}</span>
            <small>${player.level === 5 ? "I did it. I win." : "I did it"}</small>
          </button>
          <div class="wg-row">
            <button
              type="button"
              id="wgChangeBtn"
              class="ghost"
              ?disabled=${player.changed && !freeSwap(player)}
              @click=${a.change}
            >
              <span>${actIcon("swap")}${guild.change}</span>
              <small
                >${freeSwap(player) ? "Swap it for free" : player.changed ? `Swap used. Free after ${FREE_SWAP_AFTER} turns` : "Swap it, once per rank"}</small
              >
            </button>
            <button type="button" id="wgFailBtn" class="ghost" @click=${a.fail}>
              <span>${actIcon("fail")}${guild.failed}</span>
              <small>Fail it, new one next turn</small>
            </button>
          </div>
          <button type="button" id="wgEndTurnBtn" class="ghost wg-wide" @click=${a.endTurn}>
            <span>${actIcon("keep")}${guild.hold}</span>
            <small>${`Keep the ${noun} and end my turn`}</small>
          </button>`
      : html`<p class="wg-between">
            ${`Your next ${noun} arrives at the start of your next turn.`}
          </p>
          <button type="button" id="wgEndTurnBtn" class="wg-primary" @click=${a.endTurn}>
            End my turn
          </button>`
  }
  ${player.bank ? savedBoon(player, seat, s, a) : nothing} ${arrived.length ? boonHelp : nothing}`;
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
      <button type="button" id="wgTakeBtn" class="wg-primary" @click=${() => a.takeReward()}>
        ${boon.when === "now" ? "Used it" : "Send it to my next turn"}
      </button>
      ${boonHelp}
    </section>`;
  const closed = (id: string, card: GuildBoon, what: string): TemplateResult =>
    casket({
      guild: player.guild,
      id,
      title: what,
      what: what.toLowerCase().replace("boon", "Boon"),
      open: s.open === id,
      setOpen: (open) => a.seal(open ? id : null),
      content: () => boonCard(card),
    });
  const old = player.bank ? guildBoonById(player.bank) : undefined;
  return html`<section class="wg-reward">
    ${promoted} ${closed("new", boon, "Your secret Boon")}
    <button type="button" id="wgUseNowBtn" class="wg-primary" @click=${() => a.takeReward("use")}>
      <span>Use it now</span>
      <small>Show it to the table and put it on the stack</small>
    </button>
    ${
      old
        ? html`<p class="wg-note wg-news">
              ${`Or save it. ${guild.bank} holds one Boon, so choose which to keep.`}
            </p>
            ${closed("old", old, "The Boon you already have")}
            <div class="wg-row">
              <button type="button" id="wgTakeBtn" @click=${() => a.takeReward("save")}>
                Save the new one
              </button>
              <button type="button" id="wgKeepBtn" @click=${() => a.takeReward("old")}>
                Keep the old one
              </button>
            </div>`
        : html`<button
            type="button"
            id="wgTakeBtn"
            class="ghost wg-wide"
            @click=${() => a.takeReward("save")}
          >
            <span>Save it for later</span>
            <small>${`${guild.bank} keeps it secret until you use it`}</small>
          </button>`
    }
    ${boonHelp}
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
