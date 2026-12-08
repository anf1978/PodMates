// The re2js stand-in (103): Firestore only reaches it from Pipelines regex/LIKE evaluation, inside
// try/catch, and it must keep failing loudly rather than matching anything.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RE2JS } from "../scripts/re2js-stub.mjs";

describe("re2js stub", () => {
  it("throws on compile", () => {
    expect(() => RE2JS.compile()).toThrow(/not bundled/);
  });

  it("covers every way the bundled Firestore uses re2js", () => {
    const dir = new URL("../node_modules/@firebase/firestore/dist/", import.meta.url);
    const common = readFileSync(new URL("index.esm.js", dir), "utf8").match(
      /from '(\.\/common-[\w-]+\.esm\.js)'/,
    );
    expect(common).not.toBeNull();
    const source = readFileSync(new URL(common![1], dir), "utf8");
    // Only RE2JS.compile(...), only inside the three Pipelines string functions. A Firebase upgrade that uses
    // re2js anywhere else fails here: then drop the alias or extend the stub.
    const uses = [...source.matchAll(/RE2JS\.(\w+)/g)].map((m) => m[1]);
    expect(new Set(uses)).toEqual(new Set(["compile"]));
    expect(uses.length).toBeLessThanOrEqual(3);
    expect(source).toContain("class __PRIVATE_CoreRegexContains");
  });
});
