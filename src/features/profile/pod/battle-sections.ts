// The Battles and Versus tabs of a pod's profile.
import { html, nothing, type TemplateResult } from "../../../ui/html.ts";
import { podStandings, type Standing } from "./battles.ts";
import { barRows, monthBars, podRadar } from "./charts.ts";
import { ownerDot, section } from "./sections.ts";
import { playerColor, type PodActions, type PodPlayer, type PodState } from "./state.ts";
import { averagePace, averageSpark, axisAverages, winStyles, type PodDeck } from "./stats.ts";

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
      label: row.name,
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
  const rivals = stats.rivalries.filter((pair) => pair.battles > 1).slice(0, TOP);
  return html`
    ${section(
      "Pod standings",
      standings.length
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
              ${standings.map(
                (row) =>
                  html`<tr>
                    <td>${ownerDot(state, row.key)}${row.name}</td>
                    <td>${row.wins}</td>
                    <td>${row.decided}</td>
                    <td>${`${Math.round((row.wins / row.decided) * 100)}%`}</td>
                  </tr>`,
              )}
            </tbody>
          </table>`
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
                    <span>${ownerDot(state, pair.a)}${pair.aName}</span>
                    <strong
                      >${pair.aWins + pair.bWins ? `${pair.aWins} – ${pair.bWins}` : "vs"}</strong
                    >
                    <span>${ownerDot(state, pair.b)}${pair.bName}</span>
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

function picker(
  state: PodState,
  side: 0 | 1,
  chosen: [PodPlayer, PodPlayer],
  actions: PodActions,
): TemplateResult {
  return html`<select
    aria-label=${side ? "Second player" : "First player"}
    @change=${(event: Event) => {
      const next = (event.currentTarget as HTMLSelectElement).value;
      const pair: [string, string] = [chosen[0].key, chosen[1].key];
      // Choosing the other side's player swaps the two.
      if (pair[side ? 0 : 1] === next) pair[side ? 0 : 1] = pair[side];
      pair[side] = next;
      actions.update({ versus: pair });
    }}
  >
    ${state.players.map(
      (player) =>
        html`<option value=${player.key} .selected=${player.key === chosen[side].key}>
          ${player.name}
        </option>`,
    )}
  </select>`;
}

export function versusTab(state: PodState, decks: PodDeck[], actions: PodActions): TemplateResult {
  if (state.players.length < 2)
    return html`<p class="pp-empty">
      Two players with shared decks are needed for this. Ask a podmate to save a deck.
    </p>`;
  const find = (key: string | undefined) => state.players.find((player) => player.key === key);
  const chosen: [PodPlayer, PodPlayer] = [
    find(state.versus?.[0]) || state.players[0]!,
    find(state.versus?.[1]) || state.players[1]!,
  ];
  const [mine, theirs] = chosen.map((player) => decks.filter((deck) => deck.owner === player.key));
  // Two players past the end of the palette can share a colour; the second then takes the accent.
  const colors = [chosen[0].color, chosen[1].color];
  if (colors[0] === colors[1]) colors[1] = "var(--cyan)";
  const pair = state.battles?.rivalries.find(
    (row) =>
      (row.a === chosen[0].key && row.b === chosen[1].key) ||
      (row.b === chosen[0].key && row.a === chosen[1].key),
  );
  const wins =
    pair && (pair.a === chosen[0].key ? [pair.aWins, pair.bWins] : [pair.bWins, pair.aWins]);
  const rows: [string, string, string][] = [
    ["Decks", String(mine!.length), String(theirs!.length)],
    ["Average Spark", averageSpark(mine!).toFixed(1), averageSpark(theirs!).toFixed(1)],
    ["Average pace", averagePace(mine!).toFixed(1), averagePace(theirs!).toFixed(1)],
    ["Usual win", winStyles(mine!)[0]?.name || "–", winStyles(theirs!)[0]?.name || "–"],
  ];
  if (wins) rows.push(["Wins when both play", String(wins[0]), String(wins[1])]);
  return html`<div class="pod-versus">
      ${picker(state, 0, chosen, actions)}<strong>vs</strong>${picker(state, 1, chosen, actions)}
    </div>
    ${section(
      `${chosen[0].name} and ${chosen[1].name}`,
      html`${podRadar([
          { name: chosen[0].name, color: colors[0]!, values: axisAverages(mine!) },
          { name: chosen[1].name, color: colors[1]!, values: axisAverages(theirs!) },
        ])}
        <table class="pod-versus-table">
          <tbody>
            ${rows.map(
              ([label, a, b]) =>
                html`<tr>
                  <td>${a}</td>
                  <th scope="row">${label}</th>
                  <td>${b}</td>
                </tr>`,
            )}
          </tbody>
        </table>`,
      pair
        ? `The average of each player's decks. They have shared ${plural(pair.battles, "battle")}.`
        : "The average of each player's decks.",
    )}`;
}
