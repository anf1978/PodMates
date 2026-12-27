import { describe, expect, it } from "vitest";
import { GUILD_IDS, GUILDS, LEVELS, type GuildId, type Level } from "./guilds";
import { BANDS, TASKS, taskById, type Task } from "./tasks";

const list = (guild: GuildId | null, level: Level): Task[] =>
  TASKS.filter((t) => t.guild === guild && t.level === level);
const mean = (tasks: readonly Task[]): number =>
  tasks.reduce((sum, t) => sum + t.score, 0) / tasks.length;
/** Every list, shared and guild, at every level. */
const written = LEVELS.flatMap((level) =>
  [null, ...GUILD_IDS]
    .map((guild) => ({ guild, level, tasks: list(guild, level) }))
    .filter((l) => l.tasks.length),
);

describe("task difficulty", () => {
  it("scores every task inside its level's band", () => {
    const wrong = TASKS.filter((t) => t.score < BANDS[t.level][0] || t.score > BANDS[t.level][1]);
    expect(wrong.map((t) => `${t.id} ${t.score}`)).toEqual([]);
    expect(
      TASKS.every((t) => t.effort.length === 4 && t.effort.every((n) => n >= 0 && n <= 5)),
    ).toBe(true);
  });

  it("gives every guild the same number of tasks, average and spread at a level", () => {
    expect(written).toHaveLength(LEVELS.length * (GUILD_IDS.length + 1));
    for (const { guild, level, tasks } of written.filter((l) => l.guild)) {
      const [low, high] = BANDS[level];
      const label = `${guild} ${level}`;
      expect(tasks.length, label).toBe(10);
      expect(mean(tasks), label).toBeCloseTo((low + high) / 2, 5);
      const spread = [low, low + 1, high].map((s) => tasks.filter((t) => t.score === s).length);
      expect(spread, label).toEqual([3, 4, 3]);
    }
  });

  it("keeps the shared lists on the same average", () => {
    for (const { level, tasks } of written.filter((l) => !l.guild)) {
      const [low, high] = BANDS[level];
      expect(tasks.length, String(level)).toBeGreaterThanOrEqual(50);
      expect(Math.abs(mean(tasks) - (low + high) / 2), String(level)).toBeLessThan(0.15);
    }
  });

  it("gives every guild two rival tasks, and enough that any deck can be dealt", () => {
    for (const { guild, level, tasks } of written.filter((l) => l.guild)) {
      expect(tasks.filter((t) => t.rival).length, `${guild} ${level}`).toBe(2);
      expect(
        tasks.filter((t) => !t.needs.length).length,
        `${guild} ${level}`,
      ).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("task writing", () => {
  const plain = (text: string): string =>
    text
      .toLowerCase()
      .replace(/[^a-z ]/g, "")
      .trim();

  it("never repeats a task, even with only its numbers changed at one level", () => {
    expect(new Set(TASKS.map((t) => t.id)).size).toBe(TASKS.length);
    expect(new Set(TASKS.map((t) => t.text)).size).toBe(TASKS.length);
    for (const level of LEVELS) {
      const texts = TASKS.filter((t) => t.level === level).map((t) =>
        plain(
          t.text.replace(
            /\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|fourteen|twenty|thirty|\d+)\b/gi,
            "",
          ),
        ),
      );
      const twice = texts.filter((t, i) => texts.indexOf(t) !== i);
      expect(twice, String(level)).toEqual([]);
    }
  });

  it("is short enough to read in a glance and says 'turn' only when it must", () => {
    for (const t of TASKS) {
      expect(t.text.length, t.id).toBeLessThanOrEqual(110);
      expect(t.text, t.id).not.toMatch(/this turn/);
      expect(t.text, t.id).toMatch(/[.]$/);
    }
  });

  it("can be looked up by id", () => {
    expect(taskById("rakdos-1-01")?.guild).toBe("rakdos");
    expect(taskById("nope")).toBeUndefined();
  });
});

describe("Rumours", () => {
  it("belong to the fifth-rank tasks only, one written for each", () => {
    const rumours = TASKS.filter((t) => t.level === 5).map((t) => t.rumour ?? "");
    expect(TASKS.filter((t) => t.level < 5 && t.rumour !== null)).toEqual([]);
    expect(new Set(rumours).size).toBe(rumours.length);
    for (const line of rumours) {
      expect(line).toMatch(/^[A-Z].{39,129}[.]$/);
      // The amount and the target stay secret.
      expect(line).not.toMatch(/\d|\{/);
    }
  });
});

describe("guild language", () => {
  it("is different for every guild", () => {
    for (const key of ["task", "scroll", "done", "failed", "change", "hold", "bank"] as const)
      expect(new Set(GUILD_IDS.map((g) => GUILDS[g][key])).size, key).toBe(GUILD_IDS.length);
    const ranks = GUILD_IDS.flatMap((g) => GUILDS[g].ranks);
    expect(new Set(ranks).size).toBe(ranks.length);
  });
});
