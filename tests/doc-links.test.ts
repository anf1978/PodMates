// Every relative link and #heading link in the repository's Markdown files resolves, so a doc that moves or a
// heading that is renamed fails here instead of sending the next reader nowhere.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));
// Tracked files plus new ones not committed yet; a file deleted but not committed is skipped.
const files = execFileSync(
  "git",
  ["ls-files", "--cached", "--others", "--exclude-standard", "*.md"],
  { cwd: root, encoding: "utf8" },
)
  .split("\n")
  .filter((file) => file && existsSync(join(root, file)));

const withoutFences = (text: string): string => text.replace(/^( *)(```+|~~~+)[\s\S]*?^\1\2/gm, "");

/** The #anchors GitHub gives a file's headings; a repeated heading gets -1, -2, … */
function anchors(text: string): Set<string> {
  const seen = new Map<string, number>();
  const found = new Set<string>();
  for (const [, heading] of withoutFences(text).matchAll(/^#{1,6} +(.+?) *$/gm)) {
    const slug = heading
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}_ -]/gu, "")
      .replace(/ /g, "-");
    const n = seen.get(slug) ?? 0;
    seen.set(slug, n + 1);
    found.add(n ? `${slug}-${n}` : slug);
  }
  return found;
}

/** The link targets in a file, leaving out code and links to other sites. */
function links(text: string): string[] {
  const prose = withoutFences(text).replace(/`[^`\n]*`/g, "");
  const inline = [...prose.matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)];
  const reference = [...prose.matchAll(/^\[[^\]]+\]: +<?([^\s>]+)>?/gm)];
  return [...inline, ...reference]
    .map((match) => match[1])
    .filter((link) => !/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(link));
}

function brokenLinks(file: string, text: string): string[] {
  return links(text).filter((link) => {
    const [path, anchor] = link.split("#");
    const target = path ? join(root, dirname(file), decodeURIComponent(path)) : join(root, file);
    if (!existsSync(target)) return true;
    if (!anchor || !/\.md$/.test(target)) return false;
    return !anchors(path ? readFileSync(target, "utf8") : text).has(anchor);
  });
}

it("spots a missing file and a missing heading, and leaves code and other sites alone", () => {
  const text = [
    "# One & two",
    "[here](#one--two) [site](https://example.com/x.md) `[code](gone.md)`",
    "```",
    "[fenced](gone.md)",
    "```",
    "[file](gone.md) [heading](#three) [guide](CLAUDE.md#no-such-heading)",
  ].join("\n");
  expect(brokenLinks("README.md", text)).toEqual([
    "gone.md",
    "#three",
    "CLAUDE.md#no-such-heading",
  ]);
});

it("finds the Markdown files", () => {
  expect(files).toContain("CLAUDE.md");
});

it("has no broken links", () => {
  const broken = files.flatMap((file) =>
    brokenLinks(file, readFileSync(join(root, file), "utf8")).map((link) => `${file}: ${link}`),
  );
  expect(broken, "fix the link, or the file or heading it points to").toEqual([]);
});
