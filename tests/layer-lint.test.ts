// The layer rules (docs/architecture.md, "Layers") as lint sees them: which relative imports it allows from where.
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const eslint = new ESLint();

async function restricted(filePath: string, specifier: string): Promise<boolean> {
  const [result] = await eslint.lintText(`import { x } from "${specifier}";\nx();\n`, { filePath });
  return result!.messages.some(({ ruleId }) => ruleId === "no-restricted-imports");
}

describe("layer rules in lint", () => {
  it.each([
    ["src/features/pods/probe.ts", "../trades"],
    ["src/features/pods/probe.ts", "../trades/state"],
    ["src/features/pods/probe.ts", "../../features/trades/state"],
    ["src/features/pods/probe.ts", "../../app/battle"],
    ["src/features/profile/pod/probe.ts", "../../trades"],
    ["src/features/profile/pod/probe.ts", "../../trades/state"],
    ["src/features/profile/pod/probe.ts", "../../../features/trades/state"],
    ["src/features/profile/pod/probe.ts", "../../../app/battle"],
    ["src/engine/probe.ts", "../services/events"],
    ["src/engine/axes/probe.ts", "../../services/events"],
    ["src/engine/matchup/probe.ts", "../../features/matchups/state"],
    ["src/engine/matchup/probe.ts", "../../data/load-dataset"],
    ["src/engine/opening-hand/probe.ts", "../../ui/html"],
    ["src/services/probe.ts", "../features/trades/state"],
    ["src/ui/probe.ts", "../services/events"],
  ])("%s may not import %s", async (file, specifier) => {
    expect(await restricted(file, specifier)).toBe(true);
  });

  it.each([
    ["src/features/pods/probe.ts", "./state"],
    ["src/features/pods/probe.ts", "./panels/state"],
    ["src/features/pods/probe.ts", "../../ui/html"],
    ["src/features/profile/pod/probe.ts", "../state"],
    ["src/features/profile/pod/probe.ts", "../panels/state"],
    ["src/features/profile/pod/probe.ts", "../../../services/events"],
    ["src/engine/matchup/probe.ts", "../classify"],
    ["src/engine/matchup/probe.ts", "../opening-hand/rng"],
    ["src/engine/matchup/probe.ts", "../../cards/tuple"],
    ["src/engine/opening-hand/probe.ts", "../../data/game-changers"],
  ])("%s may import %s", async (file, specifier) => {
    expect(await restricted(file, specifier)).toBe(false);
  });
});
