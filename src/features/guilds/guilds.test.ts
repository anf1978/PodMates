// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import { GUILD_BOONS } from "../../data/guilds/boons";
import { GUILD_IDS, GUILDS, type GuildId, type Level } from "../../data/guilds/guilds";
import { TASKS, taskById } from "../../data/guilds/tasks";
import { closeTryADeckModal } from "../../ui/tad-modal";
import { dealTask, possible, strengthWeight, type DealRequest } from "./deal";
import { openGuilds } from "./guilds-screen";
import { mountLaunch } from "./index";
import { report, secretsOf } from "./panels";
import {
  activeSeat,
  agree,
  beginTurn,
  change,
  claim,
  dispute,
  endTurn,
  fail,
  finish,
  heardRumours,
  newGame,
  phase,
  pledge,
  readAloud,
  start,
  takeReward,
  taskText,
  toggleOut,
  useBank,
  type GuildGame,
  type GuildSeat,
} from "./state";
import { loadGame, loadSeen, saveGame, saveSeen } from "./storage";
import { guildsFor, suggestGuild } from "./traits";

const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 2 ** 32;
  return seed / 2 ** 32;
};
const seat = (player: string, colors: string, spark = 5): GuildSeat => ({
  name: `${player}'s deck`,
  player,
  commander: `${player}'s commander`,
  spark,
  colors,
  traits: ["creatures", "removal", "sac", "tokens"],
});
const table = [seat("Ana", "BR"), seat("Ben", "WU"), seat("Cy", "BRG"), seat("Dee", "")];
const begun = (seed = 1, seats = table): GuildGame =>
  beginTurn(start(newGame("g", "Night", seats)), seeded(seed), [], 0);
const player = (game: GuildGame, i = 0) => game.players[i]!;
const task = (game: GuildGame, i = 0) => taskById(player(game, i).task!.id)!;
const at = (game: GuildGame, i: number, patch: object): GuildGame => ({
  ...game,
  players: game.players.map((p, n) => (n === i ? { ...p, ...patch } : p)),
});
/** Plays the other seats' turns, so seat 0 is next. */
const roundTo = (game: GuildGame): GuildGame => {
  let next = game;
  while (activeSeat(next) !== 0) next = endTurn(readAloud(beginTurn(next, seeded(8))));
  return next;
};
const memory = (): Storage => {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  } as unknown as Storage;
};

afterEach(closeTryADeckModal);

describe("pledges", () => {
  it("offer the guilds in a deck's colours", () => {
    expect(guildsFor("BR")).toEqual(["rakdos"]);
    expect(guildsFor("BRG").sort()).toEqual(["golgari", "gruul", "rakdos"]);
    expect(guildsFor("R").sort()).toEqual(["boros", "gruul", "izzet", "rakdos"]);
    expect(guildsFor("WUBRG")).toHaveLength(10);
    expect(guildsFor("")).toEqual(["gateless"]);
  });

  it("suggest the guild the deck plays like, and can be changed only before the start", () => {
    expect(suggestGuild("BRG", ["sac", "burn"])).toBe("rakdos");
    expect(suggestGuild("BRG", ["grave", "mill"])).toBe("golgari");
    const game = pledge(newGame("g", "", table), 2, "gruul");
    expect(player(game, 2).guild).toBe("gruul");
    expect(pledge(start(game), 2, "golgari").players[2]!.guild).toBe("gruul");
  });
});

describe("dealing", () => {
  const request = (patch: Partial<DealRequest> = {}): DealRequest => ({
    guild: "rakdos",
    level: 1,
    traits: ["creatures"],
    sparkGap: 0,
    round: 3,
    opponents: [
      { seat: 1, guild: "azorius", targeted: 0 },
      { seat: 2, guild: "golgari", targeted: 0 },
    ],
    used: new Set(),
    history: [],
    ...patch,
  });

  it("only deals what the deck, the level, the guild and the table allow", () => {
    for (const t of possible(request())) {
      expect(t.level).toBe(1);
      expect([null, "rakdos"]).toContain(t.guild);
      expect(!t.needs.length || t.needs.includes("creatures")).toBe(true);
      expect(t.foes).toBeLessThanOrEqual(2);
    }
    expect(possible(request({ round: 1 })).every((t) => t.effort[2] <= 1)).toBe(true);
    const duel = request({ level: 4, opponents: [{ seat: 1, guild: "azorius", targeted: 0 }] });
    expect(possible(duel).every((t) => t.foes === 1)).toBe(true);
  });

  it("leaves out tasks used in this game, and unseen ones come before those from other nights", () => {
    const all = possible(request());
    const [last, ...rest] = all;
    const rng = seeded(3);
    for (let i = 0; i < 30; i++)
      expect(dealTask(request({ history: rest.map((t) => t.id) }), rng).id).toBe(last!.id);
    const used = new Set(rest.map((t) => t.id));
    expect(dealTask(request({ used, history: [last!.id] }), rng).id).toBe(last!.id);
    // Everything used up: it still deals rather than failing.
    expect(dealTask(request({ used: new Set(all.map((t) => t.id)) }), rng).id).toBeTruthy();
  });

  it("gives stronger decks the harder end of a level and weaker decks the easier end", () => {
    const average = (sparkGap: number): number => {
      const rng = seeded(9);
      const scores = Array.from(
        { length: 2000 },
        () => taskById(dealTask(request({ sparkGap }), rng).id)!.score,
      );
      return scores.reduce((a, b) => a + b, 0) / scores.length;
    };
    const [weak, even, strong] = [average(-1), average(0), average(1)];
    expect(even - weak).toBeGreaterThan(0.2);
    expect(strong - even).toBeGreaterThan(0.2);
    expect(strengthWeight({ level: 1, score: 4 }, 9)).toBe(
      strengthWeight({ level: 1, score: 4 }, 1.5),
    );
  });

  it("names enemies more often, and spares a player already being hunted", () => {
    const count = (targeted: number): number => {
      const rng = seeded(4);
      let azorius = 0;
      let rivals = 0;
      for (let i = 0; i < 3000; i++) {
        const { rival } = dealTask(
          request({
            opponents: [
              { seat: 1, guild: "azorius", targeted },
              { seat: 2, guild: "golgari", targeted: 0 },
            ],
          }),
          rng,
        );
        if (rival !== null) rivals++;
        if (rival === 1) azorius++;
      }
      return azorius / rivals;
    };
    expect(count(0)).toBeGreaterThan(0.68);
    expect(count(2)).toBeLessThan(0.45);
  });
});

describe("a turn", () => {
  it("deals a task whose first Rumour must be read before anything else", () => {
    const game = begun();
    expect(phase(game)).toBe("rumour");
    expect(claim(game)).toBe(game);
    expect(endTurn(game)).toBe(game);
    const read = readAloud(game);
    expect(phase(read)).toBe("play");
    expect(heardRumours(player(read))).toHaveLength(1);
  });

  it("leaks a plainer Rumour each turn a task is held, up to three", () => {
    let game = endTurn(readAloud(begun()));
    const id = player(game).task!.id;
    for (const rumours of [2, 3]) {
      game = beginTurn(roundTo(game), seeded(2));
      expect(player(game).task!.id).toBe(id);
      expect(phase(game)).toBe("rumour");
      game = readAloud(game);
      expect(heardRumours(player(game))).toHaveLength(rumours);
      game = endTurn(game);
    }
    // Nothing new to say on the fourth turn.
    expect(phase(beginTurn(roundTo(game), seeded(2)))).toBe("play");
    const lines = heardRumours(player(game));
    expect(new Set(lines).size).toBe(3);
    expect(lines[2]).toContain(GUILDS.rakdos.opener);
  });

  it("changes a task at once, but only once per rank", () => {
    const game = readAloud(begun());
    const changed = change(game, seeded(3));
    expect(player(changed).task!.id).not.toBe(player(game).task!.id);
    expect(phase(changed)).toBe("rumour");
    const read = readAloud(changed);
    expect(change(read, seeded(3))).toBe(read);
    expect(changed.log.map((e) => e.result)).toEqual(["changed"]);
  });

  it("gives a new task at the same rank on the turn after a failure", () => {
    const failed = fail(readAloud(begun()));
    expect(player(failed).task).toBeNull();
    expect(phase(failed)).toBe("play");
    const next = beginTurn(roundTo(endTurn(failed)), seeded(6));
    expect(player(next).task!.id).not.toBe(failed.log[0]!.task);
    expect(player(next).level).toBe(1);
  });

  it("promotes only when the table agrees, one rank per turn", () => {
    const claimed = claim(readAloud(begun()));
    expect(phase(claimed)).toBe("claim");
    expect(phase(dispute(claimed))).toBe("play");
    const agreed = agree(claimed, seeded(2));
    expect(phase(agreed)).toBe("reward");
    expect(player(agreed).level).toBe(2);
    const after = takeReward(agreed);
    expect(phase(after)).toBe("play");
    expect(player(after).task).toBeNull();
    expect(claim(after)).toBe(after);
    expect(task(beginTurn(roundTo(endTurn(after)), seeded(6))).level).toBe(2);
  });
});

describe("Boons", () => {
  const boon = (when: string, n = 0): string => GUILD_BOONS.filter((b) => b.when === when)[n]!.id;
  const won = (reward: string, patch = {}): GuildGame => ({
    ...at(readAloud(begun()), 0, { task: null, ...patch }),
    stage: "reward",
    reward,
  });

  it("banks one secret Boon; the player chooses which to keep", () => {
    const [first, second] = [boon("hold"), boon("hold", 1)];
    expect(player(takeReward(won(first))).bank).toBe(first);
    expect(player(takeReward(won(second, { bank: first }))).bank).toBe(second);
    expect(player(takeReward(won(second, { bank: first }), true)).bank).toBe(first);
    expect(player(useBank(takeReward(won(first)), 0)).bank).toBeNull();
  });

  it("delivers a next-turn Boon at the player's next turn, once", () => {
    let game = endTurn(takeReward(won(boon("next"))));
    expect(player(game).due).toEqual([boon("next")]);
    while (activeSeat(game) !== 0) game = endTurn(readAloud(beginTurn(game, seeded(8))));
    game = beginTurn(game, seeded(8));
    expect(game.turns.at(-1)!.arrived).toEqual([boon("next")]);
    expect(player(game).due).toEqual([]);
    expect(player(takeReward(won(boon("now"))))).toMatchObject({ bank: null, due: [] });
  });
});

describe("winning and leaving", () => {
  const final = (): GuildGame => {
    const game = readAloud(begun());
    const id = TASKS.find((t) => t.level === 5 && t.guild === "rakdos")!.id;
    return at(game, 0, { level: 5, task: { ...player(game).task!, id, rival: null } });
  };

  it("wins the game outright on a fifth-rank task", () => {
    const game = agree(claim(final()), seeded(1));
    expect(phase(game)).toBe("over");
    expect(game.winner).toMatchObject({ seat: 0, how: "task" });
  });

  it("replaces tasks that a departure makes impossible, for free", () => {
    const rival = TASKS.find((t) => t.guild === "rakdos" && t.level === 1 && t.rival)!;
    const hunting = at(readAloud(begun()), 0, {
      task: { id: rival.id, rival: 1, wording: 0, turns: 2, heard: 3 },
    });
    expect(taskText(hunting, rival.id, 1)).toContain("Ben (Azorius)");
    const now = toggleOut(hunting, 1, seeded(3));
    expect(now.turns.at(-1)!.replaced).toBe(true);
    expect(player(now).task!.id).not.toBe(rival.id);
    expect(player(now).changed).toBe(false);
    expect(phase(now)).toBe("rumour");
    // Between turns, the new one waits for the player's next turn.
    const later = toggleOut(endTurn(hunting), 1, seeded(3));
    expect(player(later).task).toBeNull();
  });

  it("gives the win to the last player standing", () => {
    let game = readAloud(begun());
    for (const s of [0, 1, 3]) game = toggleOut(game, s, seeded(2));
    expect(phase(game)).toBe("over");
    expect(game.winner).toMatchObject({ seat: 2, how: "last" });
  });

  it("tells every secret at the end, and reports without player names", () => {
    const game = finish(change(readAloud(begun()), seeded(3)));
    expect(secretsOf(game, 0).map((s) => s.outcome)).toEqual([
      "Changed, turn 1",
      "Never completed",
    ]);
    expect(report(game)).toContain("No winner");
    expect(report(game)).not.toMatch(/Ana|Ben/);
  });

  it("plays whole games to the end without a repeated task, for every guild", () => {
    GUILD_IDS.forEach((id, n) => {
      const colors = GUILDS[id as GuildId].colors;
      const rng = seeded(100 + n);
      let game = start(
        newGame("g", "", [seat("A", colors), seat("B", "WUBRG", 7), seat("C", "G", 3)]),
      );
      const levels = new Set<Level>();
      for (let i = 0; i < 400 && phase(game) !== "over"; i++) {
        const p = phase(game);
        const me = game.players[activeSeat(game)!]!;
        levels.add(me.level);
        if (p === "handover") game = beginTurn(game, rng);
        else if (p === "rumour") game = readAloud(game);
        else if (p === "claim") game = agree(game, rng);
        else if (p === "reward") game = takeReward(game);
        else if (me.task && rng() < 0.4) game = claim(game);
        else game = endTurn(game);
      }
      expect(phase(game), id).toBe("over");
      expect(levels.size, id).toBe(5);
      const dealt = game.log.map((e) => e.task);
      expect(new Set(dealt).size, id).toBe(dealt.length);
    });
  });
});

describe("saving", () => {
  it("restores a game for the same decks only, and never one with an unknown task", () => {
    const storage = memory();
    const game = begun();
    saveGame(storage, game);
    expect(loadGame(storage, "g", [...table].reverse())).toEqual(game);
    expect(loadGame(storage, "g", table.slice(1))).toBeNull();
    saveGame(storage, at(game, 0, { task: { ...player(game).task!, id: "gone" } }));
    expect(loadGame(storage, "g", table)).toBeNull();
    expect(loadGame(null, "g", table)).toBeNull();
  });

  it("remembers tasks seen on this device, the latest last", () => {
    const storage = memory();
    saveSeen(storage, ["a", "b"]);
    saveSeen(storage, ["a", "c"]);
    expect(loadSeen(storage)).toEqual(["b", "a", "c"]);
  });
});

describe("screens", () => {
  const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!;
  const open = (seed = 4) => {
    openGuilds({ key: "s", title: "Night", isHost: true }, table, {
      rng: seeded(seed),
      storage: null,
      seen: null,
    });
    $("#wgBeginBtn").click();
    $("#wgTurnBtn").click();
  };

  it("shows the launch button to the host of a charted table only", () => {
    const host = document.createElement("div");
    let isHost = false;
    const refresh = mountLaunch(host, {
      battle: () => ({ key: "g", title: "", isHost }),
      deckCount: () => 4,
      seats: () => table,
    });
    expect(host.querySelector("#guildsLaunchBtn")).toBeNull();
    isHost = true;
    refresh();
    expect(host.querySelector("#guildsLaunchBtn")).not.toBeNull();
  });

  it("asks for the Rumour to be read, then keeps the task out of the page until the seal is held", () => {
    open();
    expect($("#wgReadAloud").textContent).toBe("Read this aloud to the table");
    expect($(".wg-quote").textContent?.trim()).toBeTruthy();
    expect(document.querySelector(".wg-seal")).toBeNull();
    $("#wgReadBtn").click();
    expect(document.querySelector(".wg-task")).toBeNull();
    const seal = $("#wgSeal-task");
    seal.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    expect($(".wg-task").textContent?.trim()).toBeTruthy();
    seal.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
    expect(document.querySelector(".wg-task")).toBeNull();
    // The Enter key works like a finger.
    seal.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(document.querySelector(".wg-task")).not.toBeNull();
    seal.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", bubbles: true }));
    expect(document.querySelector(".wg-task")).toBeNull();
  });

  it("uses the guild's words, shows a claim to the table and can be undone", () => {
    open();
    $("#wgReadBtn").click();
    expect($("#wgDoneBtn").textContent).toContain("Take a Bow");
    expect($("#wgFailBtn").textContent).toContain("Booed Off");
    $("#wgDoneBtn").click();
    expect($(".wg-task").textContent?.trim()).toBeTruthy();
    $("#wgAgreeBtn").click();
    expect($(".wg-promoted").textContent).toContain("rank 2 of 5");
    $("#wgUndoBtn").click();
    expect(document.querySelector("#wgAgreeBtn")).not.toBeNull();
    $("#wgUndoBtn").click();
    expect($(".wg-rank").textContent).toContain("rank 1 of 5");
    $("#wgEndTurnBtn").click();
    expect($(".wg-player").textContent).toBe("Ben");
  });

  it("ends the war only on a second tap, then tells the secrets", () => {
    open();
    $("#wgEndBtn").click();
    expect(document.querySelector(".wg-secrets")).toBeNull();
    $("#wgEndBtn").click();
    expect($(".wg-secrets").textContent).toContain("Never completed");
  });
});
