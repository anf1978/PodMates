// The Battles tab of a pod's profile.
import { html, nothing, type TemplateResult } from "../../../ui/html.ts";
import { podStandings, type Standing } from "./battles.ts";
import { barRows, monthBars } from "./charts.ts";
import { podium, podiumPlaces, winRate } from "./podium.ts";
import { ownerBadge } from "./owner-badge.ts";
import { section } from "./sections.ts";
import { playerColor, type PodState } from "./state.ts";

const TOP = 5;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
const day = (at: number) =>
  at
    ? new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : "";

const playedBars = (state: PodState, rows: Standing[], players: boolean) =>
  barRows(
    rows.map((row) => ({
      key: row.key,
      label: players ? html`${ownerBadge(state, row.key, row.name)}${row.name}` : row.name,
      value: row.played,
      shown: String(row.played),
      color: players ? playerColor(state, row.key) : undefined,
    })),
  );

export function battlesTab(state: PodState): TemplateResult {
  const stats = state.battles;
  if (!stats)
    return html`<p class="pp-empty">
      ${
        state.battlesFailed
          ? "Your pod's battles couldn't be loaded. Close this and try again."
          : "Loading battles…"
      }
    </p>`;
  if (!stats.total)
    return html`<p class="pp-empty">
      No battles yet. Host a Gathering, chart the battle and press Log Battle, and your pod's story
      starts here.
    </p>`;
  const standings = podStandings(stats);
  const places = podiumPlaces(standings);
  const others = standings.filter((row) => !places.some((step) => step.row === row));
  const rivals = stats.rivalries.filter((pair) => pair.battles > 1).slice(0, TOP);
  return html`
    ${section(
      "Pod standings",
      standings.length
        ? html`${places.length ? podium(state, places) : nothing}${
            others.length
              ? html`<table class="pod-standings">
                  <thead>
                    <tr>
                      <th>Player</th>
                      <th>Won</th>
                      <th>Of</th>
                      <th>Win rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${others.map(
                      (row) =>
                        html`<tr>
                          <td>${ownerBadge(state, row.key, row.name)}${row.name}</td>
                          <td>${row.wins}</td>
                          <td>${row.decided}</td>
                          <td>${winRate(row)}</td>
                        </tr>`,
                    )}
                  </tbody>
                </table>`
              : nothing
          }`
        : html`<p class="pp-empty">
            No winners recorded yet. Open a battle in Chronicles &amp; Stories and press Who won?
          </p>`,
      standings.length
        ? `From the ${plural(stats.decided, "battle")} with a recorded result, out of ${stats.total}. In a four-player game, 25% is an even share.`
        : "",
    )}
    ${section("Battles by month", monthBars(stats.months), `${plural(stats.total, "battle")} logged in all.`)}
    ${stats.players.length ? section("Who plays most", playedBars(state, stats.players.slice(0, TOP), true)) : nothing}
    ${
      stats.commanders.length
        ? section(
            "Most-played commanders",
            playedBars(state, stats.commanders.slice(0, TOP), false),
          )
        : nothing
    }
    ${
      rivals.length
        ? section(
            "Rivalries",
            html`<ul class="pod-rivals">
              ${rivals.map(
                (pair) =>
                  html`<li>
                    <span>${ownerBadge(state, pair.a, pair.aName)}${pair.aName}</span>
                    <strong
                      >${pair.aWins + pair.bWins ? `${pair.aWins} – ${pair.bWins}` : "vs"}</strong
                    >
                    <span>${ownerBadge(state, pair.b, pair.bName)}${pair.bName}</span>
                    <small>${plural(pair.battles, "battle")} together</small>
                  </li>`,
              )}
            </ul>`,
            "Who shares a table most often, with each player's wins in those battles.",
          )
        : nothing
    }
    ${
      stats.fun !== null
        ? section(
            "Best nights",
            html`<ol class="pod-nights">
              ${stats.bestBattles.map(
                (battle) =>
                  html`<li>
                    <strong>${`${battle.fun.toFixed(1)} / 5`}</strong>
                    <span
                      >${battle.commanders || "Battle"}<small
                        >${[battle.title, day(battle.at)].filter(Boolean).join(" · ")}</small
                      ></span
                    >
                  </li>`,
              )}
            </ol>`,
            `The pod's average fun rating is ${stats.fun.toFixed(1)} out of 5.`,
          )
        : nothing
    }
    ${
      stats.moments.length
        ? section(
            "Best moments",
            stats.moments
              .slice(0, TOP)
              .map(
                (moment) =>
                  html`<blockquote class="pod-quote">
                    ${moment.text}<cite
                      >${[moment.by, day(moment.at)].filter(Boolean).join(", ")}</cite
                    >
                  </blockquote>`,
              ),
          )
        : nothing
    }
  `;
}
