// Battle controls only appear for a live Gathering battle, which needs a signed-in pod. This runs
// on the Vite dev server ("modules" project) and sets the battle through the page's own modules.
import { test, expect } from "./offline";
import { BATTLE, withModules } from "./modules";

const CONTROLS = "/src/features/chronicles/battle.ts";

test("battle controls ask who won before logging and keep post-battle choices host-only", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#dbStatus")).toContainText(/^Ready /);
  // Feed the comparison handoff without authenticating or writing to Firestore.
  await withModules(
    page,
    { battle: BATTLE, controls: CONTROLS },
    `battle.provideComparisonView({ show: () => ({ avgSpark: 0, spread: 0 }), destroy() {} });
    battle.showPodResults([{ name: 'Goblins', commanderLabel: 'Krenko, Mob Boss', commanders: ['Krenko, Mob Boss'],
      playerName: 'Ana', commandSpark: 5, style: 'Aggro', scores: {} }]);
    battle.setBattleContext({ podId: 'fixture-pod', gatheringId: 'fixture-battle',
      isHost: true, participants: [] });
    document.getElementById('podResultsSection').style.display = 'block';
    controls.renderBattleControls();`,
  );
  await page.getByRole("button", { name: "Battle over", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Who won?");
  await page.getByRole("button", { name: "Close ×", exact: true }).click();
  await expect(page.locator("#logBattleBtn")).toBeFocused();
  await withModules(
    page,
    { battle: BATTLE, controls: CONTROLS },
    "battle.battleContext().loggedChronicleId = 'logged'; controls.renderBattleControls();",
  );
  await expect(page.locator("#repeatBattleBtn")).toBeVisible();
  await expect(page.locator("#startNewBattleBtn")).toBeVisible();
  await withModules(
    page,
    { battle: BATTLE, controls: CONTROLS },
    "battle.battleContext().isHost = false; controls.renderBattleControls();",
  );
  await expect(page.locator("#battleControlsArea")).toContainText("thanks for playing");
  await expect(page.locator("#repeatBattleBtn")).toHaveCount(0);
});

test("table mode runs a game to its end on a phone and comes back after a reload", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/");
  await expect(page.locator("#dbStatus")).toContainText(/^Ready /);
  await page.getByRole("button", { name: "MyPods", exact: true }).click();
  await page.locator("#myPodsSampleBtn").click();
  await page.locator("#tableModeBtn").click();
  for (const seat of [2, 0, 1, 3, 4]) await page.locator(`[data-order-seat="${seat}"]`).click();
  await page.locator("#tmBeginBtn").click();
  await page.locator("#tmEndTurnBtn").click();
  await expect(page.locator(".tm-players li").nth(1)).toHaveClass(/tm-on/);
  await expect(page.locator("#tmOverBtn")).toBeInViewport();
  await page.reload();
  await page.locator(".resume-bar").getByRole("button", { name: "Resume" }).click();
  await page.locator("#tmOverBtn").click();
  await page.locator('[data-winner="0"]').click();
  await expect(page.getByRole("dialog")).toContainText("Sample table");
  await expect(page.locator(".resume-bar")).toHaveCount(0);
});
