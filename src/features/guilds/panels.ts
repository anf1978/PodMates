// War of the Guilds' public side: the table (ranks, final Rumours, banked Boons, who is still in) and the end
// of the game, when every secret comes out.
import { avatarAndName } from "../../ui/avatar";
import { guildBoonById } from "../../data/guilds/boons";
import { ENDINGS } from "../../data/guilds/endings";
import { GUILDS } from "../../data/guilds/guilds";
import { taskById } from "../../data/guilds/tasks";
import { html, nothing, type TemplateResult } from "../../ui/html";
import { badge, boonGem, crest } from "./art";
import { scene } from "./scenes";
import {
  guildName,
  phase,
  rumourOf,
  seatLabel,
  taskText,
  type Entry,
  type GuildGame,
} from "./state";
import { boonCard, taskNoun } from "./turn-view";
import type { ViewActions, ViewState } from "./view";

/** A secret Boon just used, shown to the table until they are done with it. */
export function usedView(
  game: GuildGame,
  s: ViewState,
  a: ViewActions,
): TemplateResult | typeof nothing {
  const used = s.used ? guildBoonById(s.used.boon) : undefined;
  if (!used || !s.used) return nothing;
  return html`<section class="wg-used" role="status">
    ${boonCard(used, `${seatLabel(game, s.used.seat)} reveals a secret Boon`)}
    <button type="button" class="ghost wg-small" @click=${a.dismissUsed}>Done with it</button>
  </section>`;
}

export function tableView(game: GuildGame, s: ViewState, a: ViewActions): TemplateResult {
  const locked = !!game.stage;
  return html`<details class="wg-table" open>
    <summary>The table</summary>
    <ul>
      ${game.players.map((player, i) => {
        const guild = GUILDS[player.guild];
        const out = game.out.includes(i);
        const rumour = player.task?.heard ? rumourOf(player) : null;
        const who = seatLabel(game, i);
        return html`<li class=${`wg-g-${player.guild}${out ? " wg-out" : ""}`}>
          <span class="wg-badge">${badge(player.guild)}</span>
          <div class="wg-seat-main">
            <strong>${who}</strong>
            <small
              >${`${guild.name} ${guild.ranks[player.level - 1]} · rank ${player.level} of 5`}</small
            >
            ${rumour ? html`<small class="wg-last-rumour">${`Final ${taskNoun(player.guild)}: “${rumour}”`}</small>` : nothing}
            ${
              player.bank && !out
                ? html`<button
                    type="button"
                    class="ghost wg-small"
                    ?disabled=${locked}
                    @click=${() => a.useBank(i)}
                  >
                    ${boonGem()}
                    ${
                      s.confirming === `bank-${i}`
                        ? "Tap again to reveal and use it"
                        : `Use ${who}'s saved Boon · ${guild.bank}`
                    }
                  </button>`
                : nothing
            }
          </div>
          <label class="wg-in">
            <input
              type="checkbox"
              .checked=${!out}
              ?disabled=${locked}
              @change=${() => a.toggleOut(i)}
            />
            <span>In</span>
          </label>
        </li>`;
      })}
    </ul>
  </details>`;
}

const RESULT: Record<Entry["result"], string> = {
  done: "Completed",
  failed: "Failed",
  changed: "Swapped",
  void: "Became impossible",
};

interface Secret {
  text: string;
  level: number;
  outcome: string;
}

/** Every task a player was given, in order, with what became of it. */
export function secretsOf(game: GuildGame, seat: number): Secret[] {
  const told = game.log
    .filter((e) => e.seat === seat)
    .map((e) => ({
      text: taskText(game, e.task, e.rival),
      level: e.level,
      outcome: `${RESULT[e.result]}, turn ${e.round}`,
    }));
  const { task, level } = game.players[seat]!;
  return task
    ? [...told, { text: taskText(game, task.id, task.rival), level, outcome: "Never completed" }]
    : told;
}

/** A plain-text account of the game's tasks and Boons, to tune their difficulty from. No player names. */
export function report(game: GuildGame): string {
  const lines = game.log.map((e) => {
    const seat = game.seats[e.seat]!;
    const guild = game.players[e.seat]!.guild;
    const text = taskById(e.task)?.text ?? "";
    const task = e.rival === null ? text : text.replaceAll("{rival}", guildName(game, e.rival));
    return `T${e.round} ${guild} (Spark ${seat.spark.toFixed(1)}) ${e.task} ${e.result}, held ${e.turns}: ${task}`;
  });
  const open = game.players.flatMap((p, i) =>
    p.task
      ? [
          `open ${p.guild} (Spark ${game.seats[i]!.spark.toFixed(1)}) ${p.task.id}, held ${p.task.turns}`,
        ]
      : [],
  );
  const boons = (game.boons ?? []).map(
    (b) =>
      `Boon T${b.round} ${game.players[b.seat]!.guild} ${b.boon} ${b.fate}: ${guildBoonById(b.boon)?.name ?? ""}`,
  );
  const gone = game.out.map((seat) => game.players[seat]!.guild);
  const end = game.winner
    ? `Won by ${game.players[game.winner.seat]!.guild} (${game.winner.how})`
    : "No winner";
  return [
    `War of the Guilds: ${game.seats.length} players, ${game.turns.at(-1)?.round ?? 0} game turns. ${end}.`,
    ...lines,
    ...open,
    ...boons,
    ...(gone.length ? [`left early: ${gone.join(", ")}`] : []),
  ].join("\n");
}

function finale(game: GuildGame): TemplateResult {
  const { seat, ending, how } = game.winner!;
  const player = game.players[seat]!;
  const guild = GUILDS[player.guild];
  const { title, text } = ENDINGS[player.guild][ending] ?? ENDINGS[player.guild][0]!;
  const fill = text
    .replaceAll("{player}", seatLabel(game, seat))
    .replaceAll("{commander}", game.seats[seat]!.commander);
  return html`<section class=${`wg-finale wg-finale-${player.guild}`}>
    ${scene(player.guild)}
    <span class="wg-fx" aria-hidden="true">${Array.from({ length: 18 }, () => html`<i></i>`)}</span>
    <span class="wg-finale-veil" aria-hidden="true"></span>
    <span class="wg-crest">${crest(player.guild)}</span>
    <p class="wg-kicker">${`${guild.name} wins the war`}</p>
    <h3 class="wg-player">${avatarAndName(game.seats[seat]?.uid, seatLabel(game, seat), "m")}</h3>
    <p class="wg-rank">${guild.ranks[5]}</p>
    <h4 class="wg-ending-title">${title}</h4>
    <p class="wg-ending">${fill}</p>
    ${how === "last" ? html`<p class="wg-note">The last guild standing.</p>` : nothing}
  </section>`;
}

export function overView(game: GuildGame, s: ViewState, a: ViewActions): TemplateResult {
  if (phase(game) !== "over") return html``;
  return html`${
      game.winner
        ? finale(game)
        : html`<p class="wg-intro">The guilds call a truce. Now every secret comes out.</p>`
    }
    <section class="wg-secrets">
      <h3>Every secret</h3>
      ${game.players.map((player, i) => {
        const secrets = secretsOf(game, i);
        return html`<div class=${`wg-g-${player.guild}`}>
          <h4><span class="wg-badge">${badge(player.guild)}</span>${seatLabel(game, i)}</h4>
          ${
            secrets.length
              ? html`<ol>
                  ${secrets.map(
                    (t) =>
                      html`<li>
                        ${t.text}
                        <small>${`Rank ${t.level} · ${t.outcome}`}</small>
                      </li>`,
                  )}
                </ol>`
              : html`<p class="wg-note">No tasks.</p>`
          }
        </div>`;
      })}
    </section>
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
      <button type="button" id="wgReportBtn" class="ghost wg-small" @click=${a.copyReport}>
        ${s.copied ? "Copied" : "Copy playtest report"}
      </button>
    </div>
    <button type="button" id="wgLeaveBtn" class="wg-primary" @click=${a.leave}>
      Close the game
    </button>`;
}
