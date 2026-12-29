// The end of a battle: who won saves it, how fun it was follows, a sample writes nothing.
// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import * as cloud from "../../services/cloud/chronicles";
import { logBattle } from "../../services/cloud/gatherings";
import { closeTryADeckModal } from "../../ui/tad-modal";
import { configureChronicles, finishBattle } from "./index";

vi.mock("../../services/cloud/session", () => ({ getCurrentUser: () => ({ uid: "me" }) }));
vi.mock("../../services/cloud/chronicles", () => ({
  loadAllChronicles: vi.fn(async () => []),
  addChronicleFeedback: vi.fn(async () => {}),
  setChronicleWinner: vi.fn(async () => {}),
}));
vi.mock("../../services/cloud/members", () => ({ loadPodMembers: vi.fn(async () => []) }));
vi.mock("../../services/cloud/pods", () => ({ loadPodDoc: vi.fn(async () => ({})) }));
vi.mock("../../services/cloud/gatherings", () => ({ logBattle: vi.fn() }));
vi.mock("../../services/cloud/deck-notes", () => ({ saveSparkCheck: vi.fn(async () => {}) }));
vi.mock("../../services/report-error", () => ({ reportError: vi.fn() }));
vi.mock("../../ui/toast", () => ({ showToast: vi.fn() }));

const battle = () => ({
  context: { podId: "pod-a", gatheringId: "g1", participants: [{ uid: "me" }] },
  decks: [{ commanderLabel: "Atraxa", commandSpark: 6.3, style: "Engine" }],
});
const battleLogged = vi.fn(() => true);
const click = (selector: string): void =>
  document.querySelector<HTMLButtonElement>(selector)!.click();

beforeEach(() => {
  vi.clearAllMocks();
  configureChronicles({
    podId: () => "pod-a",
    confirm: vi.fn(),
    confirmDelete: vi.fn(),
    requireAccount: () => true,
    battle: () => null,
    battleLogged,
    context: () => null,
    setContext: vi.fn(),
    clearDecks: vi.fn(),
    ready: () => true,
    analyze: vi.fn(),
    colors: ["red"],
    results: vi.fn(),
    openGathering: vi.fn(),
    confirmAction: vi.fn(),
  });
});
afterEach(closeTryADeckModal);

it("saves the battle with its winner in one tap, and sends the fun rating on the way out", async () => {
  vi.mocked(logBattle).mockResolvedValueOnce("new-battle");
  const settled = vi.fn();
  const { context, decks } = battle();
  finishBattle({ context, decks, length: { turns: 9, minutes: 48 }, settled });
  expect(logBattle).not.toHaveBeenCalled();
  click('[data-winner="0"]');
  await vi.waitFor(() => expect(settled).toHaveBeenCalledOnce());
  expect(logBattle).toHaveBeenCalledWith(
    "pod-a",
    "g1",
    expect.objectContaining({
      gatheringId: "g1",
      participants: ["me"],
      winnerDeck: 0,
      length: { turns: 9, minutes: 48 },
    }),
  );
  expect(battleLogged).toHaveBeenCalledWith(context, "new-battle");
  expect(document.querySelector("#tadOverlay")!.textContent).toContain("9 turns · 48 min");
  click('[data-rate="2"]');
  click('[data-rate="4"]');
  expect(cloud.addChronicleFeedback).not.toHaveBeenCalled();
  click("#tadCloseBtn");
  expect(document.querySelector("#tadOverlay")).toBeNull();
  await vi.waitFor(() =>
    expect(cloud.addChronicleFeedback).toHaveBeenCalledExactlyOnceWith("pod-a", "new-battle", {
      fun: 4,
      accuracy: null,
    }),
  );
});

it("changes the winner of a battle already logged instead of logging it twice", async () => {
  const { context, decks } = battle();
  finishBattle({ context: { ...context, loggedChronicleId: "done" }, decks });
  click('[data-winner="-1"]');
  await vi.waitFor(() =>
    expect(cloud.setChronicleWinner).toHaveBeenCalledWith("pod-a", "done", -1),
  );
  expect(logBattle).not.toHaveBeenCalled();
  await vi.waitFor(() =>
    expect(document.querySelector("#tadOverlay")!.textContent).toContain("A draw"),
  );
});

it("keeps the question open when saving fails, and saves nothing when it isn't over yet", async () => {
  vi.mocked(logBattle).mockRejectedValueOnce(new Error("offline"));
  const back = vi.fn();
  finishBattle({ ...battle(), back });
  click('[data-winner="0"]');
  await vi.waitFor(() =>
    expect(document.querySelector("#finishStatus")!.textContent).toContain("offline"),
  );
  click("#finishBackBtn");
  expect(back).toHaveBeenCalledOnce();
  expect(cloud.setChronicleWinner).not.toHaveBeenCalled();
});

it("carries the fun rating into the full survey, so the battle is rated once", async () => {
  vi.mocked(logBattle).mockResolvedValueOnce("new-battle");
  finishBattle(battle());
  click('[data-winner="0"]');
  await vi.waitFor(() => expect(document.querySelector("#finishMoreBtn")).not.toBeNull());
  click('[data-rate="5"]');
  click("#finishMoreBtn");
  click("#submitFeedbackBtn");
  await vi.waitFor(() => expect(document.querySelector("#finishAgainBtn")).not.toBeNull());
  expect(document.querySelector("[data-rate]")).toBeNull();
  click("#tadCloseBtn");
  expect(cloud.addChronicleFeedback).toHaveBeenCalledOnce();
  expect(vi.mocked(cloud.addChronicleFeedback).mock.calls[0][2]).toMatchObject({ fun: 5 });
});

it("walks a sample table through the same steps and writes nothing", () => {
  const { decks } = battle();
  finishBattle({ context: null, decks });
  click('[data-winner="0"]');
  return vi.waitFor(() => {
    expect(document.querySelector("#tadOverlay")!.textContent).toContain("Sample table");
    expect(document.querySelector("[data-rate]")).toBeNull();
    expect(logBattle).not.toHaveBeenCalled();
  });
});
