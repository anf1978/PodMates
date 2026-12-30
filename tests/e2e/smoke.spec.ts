import type { Page } from "@playwright/test";
import { test, expect } from "./offline";

async function expectAnalysis(page: Page) {
  await expect(page.getByRole("heading", { name: /Deck profile$/ })).toBeVisible();
  const chart = page.locator("#chartArea");
  await expect(chart.locator("svg.radar")).toBeVisible();
  await expect(chart.locator("svg polygon.deck-shape")).toBeVisible();
  await expect(chart.locator("svg .deck-point")).toHaveCount(5);
  await expect(chart.locator("svg .axis-label")).toHaveText([
    /Speed/,
    /Consistency/,
    /Versatility/,
    /Venom/,
    /Power level/,
  ]);

  for (const [heading, content] of [
    ["Key pieces and combos", "#keyPiecesArea"],
    ["Mana curve", "#manaCurveArea"],
    ["Win condition and table vibe", "#winConCallout"],
    ["Official Bracket signals", "#bracketArea"],
    ["Card type frequency and curve", "#typeTableArea"],
    ["Stress test", "#stressTestArea"],
    ["Mana base: cost vs production", "#manaBaseArea"],
    ["Synergy profile", "#synergyArea"],
    ["Commander centrality", "#centralityArea"],
    ["Structure and legality", "#legalityArea"],
  ]) {
    const summary = page.locator("summary").filter({ hasText: heading });
    await expect(summary).toBeVisible();
    const details = summary.locator("..");
    if ((await details.getAttribute("open")) === null) await summary.click();
    await expect(page.locator(content)).toBeVisible();
    await expect(page.locator(content)).not.toBeEmpty();
  }

  // The panels moved into src/features/deck-chart draw real content, not just a container.
  await expect(page.locator("#manaCurveArea svg.dc-curve-svg polyline")).toBeVisible();
  await expect(
    page.locator("#typeTableArea table.type-table tbody tr.dc-type-row").first(),
  ).toBeVisible();
  await expect(page.locator("#typeTableArea .dc-bucket-bar")).toHaveCount(8);
  await expect(page.locator("#manaBaseArea .dc-mb-row").first()).toBeVisible();
  await expect(page.locator("#legalityBadge")).toHaveClass(/dc-badge-(ok|notes)/);
}

test("card DB loads, a sample deck charts, and a pasted decklist analyses", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#dbStatus")).toContainText(/^Ready .* cards.*loaded/);
  // The page's own fonts arrive (164); a wrong path would only show as a different typeface.
  expect(
    await page.evaluate(async () => {
      const faces = ["bold 16px Alegreya", "16px 'STIX Two Text'"];
      const loaded = await Promise.all(faces.map((face) => document.fonts.load(face)));
      return loaded.map((found) => found.map((face) => face.status));
    }),
  ).toEqual([["loaded"], ["loaded"]]);
  await expect(page.locator("#dataFreshness")).toContainText(
    /Card data as of \d{4}-\d{2}-\d{2} · Win-rates as of \d{4}-\d{2}-\d{2}/,
  );
  const chartButton = page.getByRole("button", { name: "Chart deck", exact: true });
  await expect(chartButton).toBeEnabled();

  await page.getByRole("button", { name: "Ready-made", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Try a deck", exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Browse by archetype/ }).click();
  await page.getByRole("button", { name: /^Voltron\b/ }).click();
  await page.getByRole("button", { name: /Uril, the Miststalker/ }).click();
  await expect(page.locator("#decklistInput")).not.toHaveValue("");
  await chartButton.click();
  await expect(page.locator("#status")).toContainText(/^Charted \d+ cards/);
  await expectAnalysis(page);

  await page.getByRole("button", { name: "Start again", exact: true }).click();
  await page
    .locator("#decklistInput")
    .fill(
      [
        "Commander:",
        "1 Atraxa, Praetors' Voice",
        "Deck:",
        "1 Sol Ring",
        "1 Arcane Signet",
        "1 Swords to Plowshares",
        "1 Command Tower",
        "4 Forest",
      ].join("\n"),
    );
  await chartButton.click();
  await expect(page.locator("#status")).toContainText("Charted 9 cards (6 unique)");
  await expect(page.locator("#status")).toContainText("Commander: Atraxa, Praetors' Voice");
  await expect(page.locator("#notFoundBox")).toBeEmpty();
  await expectAnalysis(page);
});

test("Try-a-Deck shows loading without blocking DB-ready, and closing cancels rendering", async ({
  page,
}) => {
  let releaseDataset!: () => void;
  const pendingDataset = new Promise<void>((resolve) => {
    releaseDataset = resolve;
  });

  await page.route("**/data/TRY_A_DECK_OPTIONS.json*", async (route) => {
    await pendingDataset;
    await route.continue();
  });
  try {
    await page.goto("/");
    await page.getByRole("button", { name: "Ready-made", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Try a deck", exact: true })).toBeVisible();
    await expect(page.locator("#tadModal")).toContainText("Loading...");
    await expect(page.locator("#dbStatus")).toContainText(/^Ready .* cards.*loaded/);
    await expect(page.getByRole("button", { name: "Chart deck", exact: true })).toBeEnabled();
    await page.locator("#tadCloseBtn").click();
    releaseDataset();
    await expect(page.locator("#tadOverlay")).toHaveCount(0);
    await page.getByRole("button", { name: "Ready-made", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Try a deck", exact: true })).toBeVisible();
    await page.getByRole("button", { name: /Browse by archetype/ }).click();
    await expect(page.getByRole("button", { name: /^Voltron\b/ })).toBeVisible();
  } finally {
    releaseDataset();
  }
});

test("DB-ready waits for the bot-published win-rate dataset", async ({ page }) => {
  let releaseDataset!: () => void;
  const pendingDataset = new Promise<void>((resolve) => {
    releaseDataset = resolve;
  });
  await page.route("**/data/winrates.json*", async (route) => {
    await pendingDataset;
    await route.continue();
  });
  try {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Chart deck", exact: true })).toBeDisabled();
    await expect(page.locator("#dbStatus")).not.toContainText(/^Ready /);
    releaseDataset();
    await expect(page.locator("#dbStatus")).toContainText(/^Ready .* cards.*loaded/);
    await expect(page.getByRole("button", { name: "Chart deck", exact: true })).toBeEnabled();
    // The loaded win-rates and tags themselves: card-data.modules.spec.ts.
  } finally {
    releaseDataset();
  }
});
