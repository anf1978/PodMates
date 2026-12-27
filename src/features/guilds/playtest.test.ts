// @vitest-environment happy-dom
// What the first real game asked for: free swaps for tasks held too long, a choice for secret Boons, no task
// back after an undo, and big-number tasks only for decks built for them.
import { afterEach, describe, expect, it } from "vitest";
import { GUILD_BOONS, guildBoonById } from "../../data/guilds/boons";
import { TASKS } from "../../data/guilds/tasks";
import { closeTryADeckModal } from "../../ui/tad-modal";
import { openGuilds } from "./guilds-screen";
import { report } from "./panels";
import {
  beginTurn,
  change,
  finish,
  newGame,
  start,
  takeReward,
  useBank,
  type GuildGame,
  type GuildSeat,
  type PlayerState,
} from "./state";
import { saveGame } from "./storage";

const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
const seats: GuildSeat[] = ["Ana", "Ben", "Cy"].map((player, i) => ({
  name: `Deck ${i}`,
  player,
  commander: `Commander ${i}`,
  spark: 5,
  colors: ["BR", "WU", "BG"][i]!,
  traits: ["creatures", "removal", "draw", "ramp"],
}));
const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const begun = (patch: Partial<PlayerState> = {}): GuildGame => {
  const game = beginTurn(start(newGame("g", "", seats)), seeded(5));
  return { ...game, players: game.players.map((p, i) => (i === 0 ? { ...p, ...patch } : p)) };
};
const heldFor = (turns: number, changed = false): GuildGame =>
  begun({ changed, task: { id: "shared-1-06", rival: null, turns, heard: false } });
const show = (game: GuildGame): void => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => void values.set(k, v),
    removeItem: (k: string) => void values.delete(k),
  } as unknown as Storage;
  saveGame(storage, game);
  openGuilds({ key: "g", title: "", isHost: true }, seats, { rng: seeded(8), storage, seen: null });
};

afterEach(() => {
  document.getElementById("tadCloseBtn")?.click();
  closeTryADeckModal();
});

describe("swapping", () => {
  it("is free for a task held three turns, even after the rank's swap is used", () => {
    expect(change(heldFor(2, true), seeded(2)).log).toHaveLength(0);
    const free = change(heldFor(3), seeded(2));
    expect(free.log).toHaveLength(1);
    expect(free.players[0]!.changed).toBe(false);
    expect(change(heldFor(3, true), seeded(2)).players[0]!.changed).toBe(true);
    expect(change(heldFor(2), seeded(2)).players[0]!.changed).toBe(true);
  });

  it("offers the free swap, and says when the task under the seal is new", () => {
    show(heldFor(3, true));
    expect($(".wg-news").textContent).toContain("free");
    expect($("#wgChangeBtn").hasAttribute("disabled")).toBe(false);
    $("#wgChangeBtn").click();
    expect($(".wg-news").textContent).toContain("Swapped: a new Act");
    expect($("#wgChangeBtn").hasAttribute("disabled")).toBe(true);
  });

  it("never brings back a task that an undo took out of the log", () => {
    show(heldFor(0));
    const read = (): string => {
      const seal = $("#wgSeal-task");
      seal.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
      const text = $(".wg-task").textContent!.trim();
      seal.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
      return text;
    };
    const texts = new Set<string>();
    for (let i = 0; i < 25; i++) {
      $("#wgChangeBtn").click();
      texts.add(read());
      $("#wgUndoBtn").click();
    }
    expect(texts.size).toBe(25);
  });
});

describe("secret Boons", () => {
  const [boon, other] = GUILD_BOONS.filter((b) => b.when === "hold").map((b) => b.id);
  const won = (bank: string | null = null): GuildGame => ({
    ...begun({ task: null, bank }),
    stage: "reward",
    reward: boon!,
  });

  it("can be used at once, leaving a saved one alone, and the report says what became of each", () => {
    const used = takeReward(won(other), "use");
    expect(used.players[0]!.bank).toBe(other);
    const swapped = useBank(takeReward(won(other)), 0);
    expect(swapped.boons!.map((b) => [b.boon, b.fate])).toEqual([
      [other, "given up"],
      [boon, "saved"],
      [boon, "used from the bank"],
    ]);
    expect(report(finish(used))).toContain(
      `Boon T1 rakdos ${boon} used: ${guildBoonById(boon!)!.name}`,
    );
  });

  it("offer Use it now beside saving, and show the table the Boon", () => {
    show(won());
    expect($("#wgTakeBtn").textContent).toContain("Save it for later");
    expect($("#wgBoonRules").textContent).toContain("triggered ability");
    $("#wgUseNowBtn").click();
    expect($(".wg-used").textContent).toContain(guildBoonById(boon!)!.text);
    expect($(".wg-used").textContent).toContain("Ana reveals a secret Boon");
  });

  it("can be read again while saved, without showing the table", () => {
    show(begun({ bank: boon! }));
    expect(document.body.textContent).not.toContain(guildBoonById(boon!)!.text);
    $("#wgSeal-bank").dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    expect($(".wg-saved").textContent).toContain(guildBoonById(boon!)!.text);
  });
});

describe("big-number tasks", () => {
  it("ask for a deck built for them", () => {
    const big =
      /^(?:Cast (?:four|five|six) spells(?! from)|Attack with (?:six|eight|ten) or more creatures)/;
    const shared = TASKS.filter((t) => !t.guild && t.level > 2 && big.test(t.text));
    expect(shared.length).toBeGreaterThan(6);
    for (const t of shared)
      expect(["wide", "mighty", "flurry"], t.id).toEqual(expect.arrayContaining([...t.needs]));
  });
});

describe("a turn's icons", () => {
  it("are the same for every guild", () => {
    const icons = seats.map((_, i) => {
      const game = begun();
      const seat = game.players[i]!.guild;
      show({ ...game, players: game.players.map((p, n) => (n ? p : { ...p, guild: seat })) });
      const drawn = ["Done", "Change", "Fail", "EndTurn"].map(
        (b) => $(`#wg${b}Btn .wg-act`).outerHTML,
      );
      $("#tadCloseBtn").click();
      closeTryADeckModal();
      return drawn.join();
    });
    expect(new Set(icons).size).toBe(1);
  });
});
