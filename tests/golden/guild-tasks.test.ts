// War of the Guilds against real decks: whatever guild a sample deck may pledge to, there must be enough
// tasks its cards can attempt, and no guild may be left leaning on needs its decks rarely meet.
import { describe, expect, it } from "vitest";
import { analyzeDeck } from "../../src/engine/index.ts";
import { possible } from "../../src/features/guilds/deal.ts";
import { deckTraits, guildsFor } from "../../src/features/guilds/traits.ts";
import { GUILD_IDS, LEVELS, type GuildId } from "../../src/data/guilds/guilds.ts";
import { TASKS } from "../../src/data/guilds/tasks.ts";
import { yieldToEventLoop } from "../../pipelines/pricescry/yield-to-event-loop.mjs";
import { createHarness } from "./harness.ts";

describe("tasks for the sample decks", () => {
  it("leaves every deck plenty to do in every guild it can join", async () => {
    const harness = createHarness();
    const byName = new Map(harness.cards.map((card) => [card.n, card]));
    const short: string[] = [];
    const share = new Map<GuildId, number[]>();
    const opponents = [1, 2, 3].map((seat) => ({ seat, guild: "azorius" as const, targeted: 0 }));
    for (const sample of harness.samples) {
      const { matched, commanders } = harness.matchSample(sample);
      if (!matched.length) continue;
      const analysis = analyzeDeck(harness.context, matched, commanders);
      const cards = matched.map((m) => m.card);
      const traits = deckTraits(analysis, cards);
      const colors = commanders.map((name) => byName.get(name)?.ci ?? "").join("");
      for (const guild of guildsFor(colors))
        for (const level of LEVELS) {
          const tasks = possible({
            guild,
            level,
            traits,
            sparkGap: 0,
            round: 5,
            opponents,
            used: new Set(),
            history: [],
          });
          const own = tasks.filter((t) => t.guild).length;
          const written = TASKS.filter((t) => t.guild === guild && t.level === level).length;
          if (tasks.length < (level === 1 ? 35 : 10) || (written && own < 5))
            short.push(`${sample.key} ${guild} ${level}: ${tasks.length} (${own} of its own)`);
          if (level === 1) share.set(guild, [...(share.get(guild) ?? []), own]);
        }
      await yieldToEventLoop();
    }
    expect(short).toEqual([]);
    for (const guild of GUILD_IDS) {
      const counts = share.get(guild) ?? [];
      const average = counts.reduce((a, b) => a + b, 0) / counts.length;
      if (process.env.PM_SHOW) console.log(guild, counts.length, average.toFixed(2));
      expect(average, guild).toBeGreaterThanOrEqual(7);
    }
  }, 60_000);
});
