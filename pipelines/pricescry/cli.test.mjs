// The daily job runs these scripts with `node <file> …`. If the "am I the main script?" check at the bottom of one
// fails, it does nothing and still exits 0. Without arguments every script prints its usage and stops, so that shows
// the check works without reading data or calling an outside service.
import { execFile } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const dir = fileURLToPath(new URL("./", import.meta.url));
const scripts = readdirSync(dir).filter(
  (name) =>
    name.endsWith(".mjs") &&
    !name.endsWith(".test.mjs") &&
    /^if \(.*import\.meta\.url/m.test(readFileSync(join(dir, name), "utf8")),
);

/** @returns {Promise<{ code: number | string, output: string }>} */
const runWithoutArguments = (name) =>
  new Promise((resolve) =>
    execFile(process.execPath, [join(dir, name)], (error, stdout, stderr) =>
      resolve({ code: error?.code ?? 0, output: stdout + stderr }),
    ),
  );

describe("PriceScry scripts run from the command line", () => {
  it("finds the scripts the daily job runs", () => {
    const workflow = readFileSync(join(dir, "../../.github/workflows/pricescry-daily.yml"), "utf8");
    const daily = [...workflow.matchAll(/node pipelines\/pricescry\/([\w-]+\.mjs)/g)];
    expect(daily.length).toBeGreaterThan(0);
    expect(scripts).toEqual(expect.arrayContaining(daily.map((match) => match[1])));
  });

  it.concurrent.each(scripts)("%s starts", async (name) => {
    const { code, output } = await runWithoutArguments(name);
    expect(output).toContain(`node ${name}`);
    expect(code).toBe(1);
  });
});
