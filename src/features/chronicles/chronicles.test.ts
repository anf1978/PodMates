// Chronicle grouping, editing, scoped reads and optional feedback without Firebase traffic.
// @vitest-environment happy-dom
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import * as cloud from "../../services/cloud/chronicles";
import { loadPodMembers } from "../../services/cloud/members";
import { loadPodDoc } from "../../services/cloud/pods";
import {
  approveChronicleClear,
  cancelChronicleClear,
  requestChronicleClear,
} from "../../services/cloud/chronicle-clear";
import { logBattle } from "../../services/cloud/gatherings";
import { saveSparkCheck } from "../../services/cloud/deck-notes";
import { reportError } from "../../services/report-error";
import { closeTryADeckModal } from "../../ui/tad-modal";
import { emit, on } from "../../services/events";
import {
  configureChronicles,
  mount,
  refreshCloudChroniclesCache,
  runLogBattle,
  showFeedbackSurvey,
} from "./index";
import {
  canEditChronicle,
  battleEntry,
  emptyState,
  feedbackSummary,
  groupChronicles,
  type Chronicle,
} from "./state";

const fake = vi.hoisted(() => ({ user: { uid: "me" } as { uid: string } | null }));
vi.mock("../../services/cloud/session", () => ({ getCurrentUser: () => fake.user }));
vi.mock("../../services/cloud/chronicles", () => ({
  loadAllChronicles: vi.fn(),
  updateChronicleNotes: vi.fn(),
  deleteChronicleEntry: vi.fn(),
  addChronicleFeedback: vi.fn(),
  setChronicleWinner: vi.fn(async () => {}),
}));
vi.mock("../../services/cloud/members", () => ({ loadPodMembers: vi.fn() }));
vi.mock("../../services/cloud/pods", () => ({ loadPodDoc: vi.fn(async () => ({})) }));
vi.mock("../../services/cloud/chronicle-clear", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../services/cloud/chronicle-clear")>()),
  requestChronicleClear: vi.fn(async () => {}),
  approveChronicleClear: vi.fn(async () => {}),
  cancelChronicleClear: vi.fn(async () => {}),
}));
vi.mock("../../services/cloud/gatherings", () => ({ logBattle: vi.fn() }));
vi.mock("../../services/cloud/deck-notes", () => ({ saveSparkCheck: vi.fn(async () => {}) }));
vi.mock("../../services/report-error", () => ({ reportError: vi.fn() }));
vi.mock("../../ui/toast", () => ({ showToast: vi.fn() }));

function entry(overrides: Partial<Chronicle> = {}): Chronicle {
  return {
    id: "battle",
    date: "11/11/2026, 8:00 PM",
    createdAt: 1,
    notes: "A close finish.",
    loggedBy: "Alex",
    gatheringId: "gathering",
    gatheringTitle: "Wednesday",
    decks: [{ commander: "Atraxa", player: "Alex", spark: "6.3" }],
    participants: ["me"],
    feedbackResponses: [],
    ...overrides,
  };
}

describe("journal state", () => {
  it("snapshots battle identity, full partner names, guest players and one-decimal Spark", () => {
    expect(
      battleEntry(
        {
          podId: "pod-a",
          gatheringId: "g1",
          gatheringTitle: "Wednesday",
          participants: [{ uid: "me" }],
        },
        [
          { commanders: ["A", "B"], commandSpark: 6.26, style: "Engine", uid: "me" },
          { name: "Guest commander", playerName: "Guest", commandSpark: 4, style: "Combat" },
        ],
        123,
      ),
    ).toEqual({
      createdAt: 123,
      date: new Date(123).toLocaleString(),
      notes: "",
      gatheringId: "g1",
      gatheringTitle: "Wednesday",
      participants: ["me"],
      decks: [
        { commander: "A / B", player: "", uid: "me", spark: "6.3", style: "Engine" },
        { commander: "Guest commander", player: "Guest", uid: null, spark: "4.0", style: "Combat" },
      ],
    });
  });

  it("preserves newest-first group order and includes older entries and arbitrary titles", () => {
    const newest = entry({ id: "new", gatheringTitle: "__proto__" });
    const older = entry({ id: "old", gatheringTitle: null });
    const repeated = entry({ id: "again", gatheringTitle: "__proto__" });
    expect([...groupChronicles([newest, older, repeated])]).toEqual([
      ["__proto__", [newest, repeated]],
      ["Earlier Chronicles", [older]],
    ]);
  });

  it("allows leaders, participants and members managing historical battles, never signed-out users", () => {
    const member = emptyState("me");
    const otherBattle = entry({ participants: ["other"] });
    expect(canEditChronicle(otherBattle, member)).toBe(false);
    expect(canEditChronicle(entry(), member)).toBe(true);
    expect(canEditChronicle(entry({ participants: [] }), member)).toBe(true);
    expect(canEditChronicle(entry(), emptyState())).toBe(false);
    expect(canEditChronicle(entry({ id: "" }), member)).toBe(false);
    for (const role of ["leader", "co-leader"] as const)
      expect(canEditChronicle(otherBattle, { ...member, role })).toBe(true);
  });

  it("averages only numeric ratings, retaining all written highlights", () => {
    const responses = [
      { uid: "a", displayName: "A", submittedAt: 1, fun: 5, accuracy: null, bestMoment: "Close!" },
      { uid: "b", displayName: "B", submittedAt: 2, fun: 4, accuracy: 3, bestMoment: "" },
      { uid: "c", displayName: "C", submittedAt: 3, fun: "1", accuracy: 5, bestMoment: "Wow!" },
    ];
    expect(feedbackSummary(responses)).toEqual({
      fun: "4.5",
      accuracy: "4.0",
      moments: ["Close!", "Wow!"],
    });
  });
});

describe("journal interactions", () => {
  let podId: string | null;
  const confirm = vi.fn<(message: string, action: () => Promise<void>) => void>();
  const confirmDelete = vi.fn<(message: string, action: () => Promise<void>) => void>();
  const requireAccount = vi.fn(() => true);
  const battle = vi.fn(() => ({
    context: { podId: "pod-a", gatheringId: "g1", participants: [{ uid: "me" }] },
    decks: [{ commanderLabel: "Atraxa", commandSpark: 6.3, style: "Engine" }],
  }));
  const battleLogged = vi.fn(() => true);
  const click = (selector: string): void =>
    document.querySelector<HTMLButtonElement>(selector)!.click();

  beforeEach(async () => {
    vi.clearAllMocks();
    localStorage.clear();
    fake.user = { uid: "me" };
    podId = "pod-a";
    document.body.innerHTML = '<div id="matchHistoryPanel" class="panel"></div>';
    configureChronicles({
      podId: () => podId,
      confirm,
      confirmDelete,
      requireAccount,
      battle,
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
    vi.mocked(cloud.loadAllChronicles).mockResolvedValue([entry()]);
    vi.mocked(loadPodMembers).mockResolvedValue([]);
    mount();
    await refreshCloudChroniclesCache();
  });
  afterEach(closeTryADeckModal);

  it("logs the captured battle through the repository and updates controls without a mid-game survey", async () => {
    vi.mocked(logBattle).mockResolvedValueOnce("new-battle");
    await runLogBattle();
    expect(logBattle).toHaveBeenCalledWith(
      "pod-a",
      "g1",
      expect.objectContaining({ gatheringId: "g1", participants: ["me"] }),
    );
    expect(battleLogged).toHaveBeenCalledWith(battle.mock.results[0].value.context, "new-battle");
    expect(document.querySelector("#feedbackStatus")).toBeNull();
    await vi.waitFor(() => expect(cloud.loadAllChronicles).toHaveBeenCalledTimes(2));
  });

  it("does not replace another dialog when a logged battle is no longer active", async () => {
    vi.mocked(logBattle).mockResolvedValueOnce("old-battle");
    battleLogged.mockReturnValueOnce(false);
    await runLogBattle();
    expect(document.querySelector("#tadOverlay")).toBeNull();
  });

  it("escapes journal content and saves notes to the pod that opened the editor", async () => {
    vi.mocked(cloud.loadAllChronicles).mockResolvedValue([
      entry({ notes: "<img src=x onerror=alert(1)>", gatheringTitle: "<script>bad()</script>" }),
    ]);
    await refreshCloudChroniclesCache();
    expect(document.querySelector("#matchLogArea img, #matchLogArea script")).toBeNull();
    click("[data-chron=edit]");
    const input = document.querySelector<HTMLTextAreaElement>("#chronicleNotesInput")!;
    expect(input.value).toBe("<img src=x onerror=alert(1)>");
    input.value = "Updated notes";
    input.dispatchEvent(new Event("input"));
    expect(document.querySelector("#chronicleNotesCount")!.textContent?.trim()).toBe("13 / 500");
    podId = "pod-b";
    click("#chronicleNotesSaveBtn");
    await vi.waitFor(() =>
      expect(cloud.updateChronicleNotes).toHaveBeenCalledWith("pod-a", "battle", "Updated notes"),
    );
    await vi.waitFor(() => expect(document.querySelector("#tadOverlay")).toBeNull());
  });

  it("confirms deletion before writing and keeps the original pod scope", async () => {
    click("[data-chron=del]");
    expect(cloud.deleteChronicleEntry).not.toHaveBeenCalled();
    expect(confirmDelete.mock.calls[0][0]).toContain("Its notes and ratings go with it");
    podId = "pod-b";
    await confirmDelete.mock.calls[0][1]();
    expect(cloud.deleteChronicleEntry).toHaveBeenCalledWith("pod-a", "battle");
  });

  it("records who won on the entry's own pod, shows it, and can clear it", async () => {
    const decks = [
      { commander: "Atraxa", player: "Alex", spark: "6.3" },
      { commander: "Yuriko", player: "<b>Sam</b>", spark: "7.1" },
    ];
    vi.mocked(cloud.loadAllChronicles).mockResolvedValue([entry({ decks })]);
    await refreshCloudChroniclesCache();
    click("[data-chron=winner]");
    await vi.waitFor(() => expect(document.querySelector('[data-winner="1"]')).not.toBeNull());
    expect(document.querySelector('[data-winner="clear"]')).toBeNull();
    vi.mocked(cloud.loadAllChronicles).mockResolvedValue([entry({ decks, winnerDeck: 1 })]);
    click('[data-winner="1"]');
    await vi.waitFor(() =>
      expect(cloud.setChronicleWinner).toHaveBeenCalledWith("pod-a", "battle", 1),
    );
    await vi.waitFor(() =>
      expect(document.querySelector(".chronicles-won b")?.textContent).toBe(
        "Won by Yuriko (<b>Sam</b>)",
      ),
    );
    click("[data-chron=winner]");
    click('[data-winner="clear"]');
    await vi.waitFor(() =>
      expect(cloud.setChronicleWinner).toHaveBeenLastCalledWith("pod-a", "battle", null),
    );
  });

  it("keeps the winner question open when saving fails, and offers it only to those who may edit", async () => {
    vi.mocked(cloud.setChronicleWinner).mockRejectedValueOnce(new Error("offline"));
    click("[data-chron=winner]");
    click('[data-winner="-1"]');
    await vi.waitFor(() =>
      expect(document.querySelector("#chronicleWinnerStatus")!.textContent).toContain("offline"),
    );
    closeTryADeckModal();
    vi.mocked(cloud.loadAllChronicles).mockResolvedValue([entry({ participants: ["other"] })]);
    await refreshCloudChroniclesCache();
    expect(document.querySelector("[data-chron=winner]")).toBeNull();
  });

  it("asks a second Steward before clearing, and only another Steward can agree", async () => {
    const member = (role: "leader" | "co-leader" | "member") => ({
      uid: "me",
      role,
      displayName: "Me",
      joinedAt: 1,
      nameClash: false,
      displayLabel: "Me",
    });
    click("#clearMatchHistoryBtn");
    expect(confirm).not.toHaveBeenCalled();
    // A lone Steward has nobody to agree.
    vi.mocked(loadPodMembers).mockResolvedValue([member("leader")]);
    vi.mocked(loadPodDoc).mockResolvedValue({ leaderId: "me", coLeaderIds: [] });
    await refreshCloudChroniclesCache();
    click("#clearMatchHistoryBtn");
    expect(confirm).not.toHaveBeenCalled();
    // With a Co-Steward, the button sends a request; nothing is deleted.
    vi.mocked(loadPodDoc).mockResolvedValue({ leaderId: "me", coLeaderIds: ["u2"] });
    await refreshCloudChroniclesCache();
    click("#clearMatchHistoryBtn");
    expect(confirm.mock.calls[0][0]).toContain("Nothing is deleted until they agree");
    await confirm.mock.calls[0][1]();
    expect(requestChronicleClear).toHaveBeenCalledWith("pod-a");
    expect(approveChronicleClear).not.toHaveBeenCalled();
    // My own open request: I can only withdraw it.
    vi.mocked(loadPodDoc).mockResolvedValue({
      leaderId: "me",
      coLeaderIds: ["u2"],
      chronicleClearRequest: { byUid: "me", byName: "Me", at: Date.now() },
    });
    await refreshCloudChroniclesCache();
    expect(document.querySelector("#chroniclesClearRequest")!.textContent).toContain(
      "Another Steward has to agree",
    );
    expect(document.querySelector("#chroniclesClearAgreeBtn")).toBeNull();
    click("#chroniclesClearCancelBtn");
    await vi.waitFor(() => expect(cancelChronicleClear).toHaveBeenCalledWith("pod-a"));
    // Another Steward's request: I can agree (after confirming) or decline.
    vi.mocked(loadPodMembers).mockResolvedValue([member("co-leader")]);
    vi.mocked(loadPodDoc).mockResolvedValue({
      leaderId: "u2",
      coLeaderIds: ["me"],
      chronicleClearRequest: { byUid: "u2", byName: "Bo", at: Date.now() },
    });
    await refreshCloudChroniclesCache();
    click("#chroniclesClearAgreeBtn");
    expect(confirm.mock.calls[1][0]).toContain("cannot be undone");
    await confirm.mock.calls[1][1]();
    expect(approveChronicleClear).toHaveBeenCalledWith("pod-a");
    // A plain member sees the request but no buttons.
    vi.mocked(loadPodMembers).mockResolvedValue([member("member")]);
    vi.mocked(loadPodDoc).mockResolvedValue({
      leaderId: "u2",
      coLeaderIds: ["u3"],
      chronicleClearRequest: { byUid: "u2", byName: "Bo", at: Date.now() },
    });
    await refreshCloudChroniclesCache();
    expect(document.querySelector("#chroniclesClearRequest")).not.toBeNull();
    expect(document.querySelector("#chroniclesClearArea button")).toBeNull();
  });

  it("does not display a slow response from an earlier pod after switching pods", async () => {
    let finish!: (entries: Chronicle[]) => void;
    vi.mocked(cloud.loadAllChronicles).mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const oldRefresh = refreshCloudChroniclesCache();
    podId = "pod-b";
    vi.mocked(cloud.loadAllChronicles).mockResolvedValue([
      entry({ gatheringTitle: "Current pod" }),
    ]);
    await refreshCloudChroniclesCache();
    finish([entry({ gatheringTitle: "Old pod" })]);
    await oldRefresh;
    expect(document.querySelector("#matchLogArea")!.textContent).toContain("Current pod");
    expect(document.querySelector("#matchLogArea")!.textContent).not.toContain("Old pod");
    fake.user = null;
    await refreshCloudChroniclesCache();
    expect(document.querySelector("#matchLogArea")!.textContent).toContain("No chapters yet");
  });

  it("offers a choice only between several pods, and never shows one pod's battles under another", async () => {
    const area = () => document.querySelector("#matchLogArea")!.textContent;
    const buttons = () => [...document.querySelectorAll<HTMLElement>("#chroniclesPods button")];
    const chosen = vi.fn();
    const off = on("pods:choose", chosen);
    emit("pods:listed", [{ id: "pod-a", name: "Friday" }]);
    expect(buttons()).toHaveLength(0);
    vi.mocked(cloud.loadAllChronicles).mockResolvedValue([
      entry({ gatheringTitle: "Friday game" }),
    ]);
    podId = "pod-a";
    await refreshCloudChroniclesCache();
    emit("pods:listed", [
      { id: "pod-a", name: "Friday" },
      { id: "pod-b", name: "<b>Sunday</b>" },
    ]);
    expect(buttons().map((b) => [b.textContent!.trim(), b.getAttribute("aria-pressed")])).toEqual([
      ["Friday", "true"],
      ["<b>Sunday</b>", "false"],
    ]);
    buttons()[1]!.click();
    expect(chosen).toHaveBeenCalledWith("pod-b");
    podId = "pod-b";
    const slow = refreshCloudChroniclesCache();
    expect(area()).toContain("Opening the Chronicles");
    expect(area()).not.toContain("Friday game");
    vi.mocked(cloud.loadAllChronicles).mockResolvedValue([]);
    await slow;
    expect(area()).not.toContain("Opening");
    off();
  });

  it("reports load failures and falls back to the existing empty journal", async () => {
    const error = new Error("offline");
    vi.mocked(cloud.loadAllChronicles).mockRejectedValueOnce(error);
    await refreshCloudChroniclesCache();
    expect(reportError).toHaveBeenCalledWith(error, { operation: "cloud" });
    expect(document.querySelector("#matchLogArea")!.textContent).toContain("No chapters yet");
  });

  it("saves independent optional ratings and trimmed highlights, while skipping writes nothing", async () => {
    showFeedbackSurvey("pod-a", "battle");
    click("#skipFeedbackBtn");
    expect(cloud.addChronicleFeedback).not.toHaveBeenCalled();
    showFeedbackSurvey("pod-a", "battle");
    click('#funRatingRow [data-rate="4"]');
    const moment = document.querySelector<HTMLTextAreaElement>("#bestMomentInput")!;
    moment.value = "  One life left!  ";
    click('#accuracyRatingRow [data-rate="5"]');
    expect(moment.value).toBe("  One life left!  ");
    click("#submitFeedbackBtn");
    await vi.waitFor(() =>
      expect(cloud.addChronicleFeedback).toHaveBeenCalledWith("pod-a", "battle", {
        fun: 4,
        accuracy: 5,
        bestMoment: "One life left!",
      }),
    );
    await vi.waitFor(() => expect(document.querySelector("#tadOverlay")).toBeNull());
    showFeedbackSurvey("pod-a", "battle");
    click("#submitFeedbackBtn");
    await vi.waitFor(() =>
      expect(cloud.addChronicleFeedback).toHaveBeenLastCalledWith("pod-a", "battle", {
        fun: null,
        accuracy: null,
        bestMoment: "",
      }),
    );
  });

  it("asks the player how their own deck played against its Spark, and saves it on that deck", async () => {
    const mine = { ref: { uid: "me", id: "d1" }, name: "Atraxa", spark: 6.4 };
    showFeedbackSurvey("pod-a", "battle", null);
    expect(document.querySelector("#sparkCheckArea")).toBeNull();
    closeTryADeckModal();
    showFeedbackSurvey("pod-a", "battle", mine);
    expect(document.querySelector("#sparkCheckArea")!.textContent).toContain(
      "How did Atraxa play against its Spark (6.4)?",
    );
    click('#sparkCheckArea [data-verdict="right"]');
    expect(
      document
        .querySelector('#sparkCheckArea [data-verdict="right"]')!
        .getAttribute("aria-pressed"),
    ).toBe("true");
    click("#submitFeedbackBtn");
    await vi.waitFor(() =>
      expect(saveSparkCheck).toHaveBeenCalledWith(mine.ref, "battle", "pod-a", "right", 6.4),
    );
    await vi.waitFor(() => expect(cloud.addChronicleFeedback).toHaveBeenCalled());
    vi.mocked(saveSparkCheck).mockClear();
    showFeedbackSurvey("pod-a", "battle", mine);
    click("#submitFeedbackBtn");
    await vi.waitFor(() => expect(cloud.addChronicleFeedback).toHaveBeenCalledTimes(2));
    expect(saveSparkCheck).not.toHaveBeenCalled();
    // A refused Spark answer still saves the battle's ratings.
    vi.mocked(saveSparkCheck).mockRejectedValueOnce(new Error("permission-denied"));
    showFeedbackSurvey("pod-a", "battle", mine);
    click('#sparkCheckArea [data-verdict="weaker"]');
    click("#submitFeedbackBtn");
    await vi.waitFor(() => expect(cloud.addChronicleFeedback).toHaveBeenCalledTimes(3));
  });

  it("keeps failed feedback open with the existing error text", async () => {
    const error = new Error("That battle was deleted");
    vi.mocked(cloud.addChronicleFeedback).mockRejectedValueOnce(error);
    showFeedbackSurvey("pod-a", "battle");
    click("#submitFeedbackBtn");
    await vi.waitFor(() =>
      expect(document.querySelector("#feedbackStatus")!.textContent).toBe(
        "Could not save: That battle was deleted",
      ),
    );
    expect(reportError).toHaveBeenCalledWith(error, { operation: "cloud", userTriggered: true });
  });
  it("lists battles to rate above the journal; Rate saves the survey and Skip only hides it here", async () => {
    vi.mocked(cloud.loadAllChronicles).mockResolvedValue([
      entry({ id: "b1", createdAt: Date.now() }),
      entry({ id: "b2", createdAt: Date.now() - 1 }),
    ]);
    await refreshCloudChroniclesCache();
    expect(document.querySelector("#chroniclesSurveys")!.textContent).toContain(
      "Battles to rate (2)",
    );
    click('[data-survey-skip="b2"]');
    expect(document.querySelector("[data-survey-skip='b2']")).toBeNull();
    expect(cloud.addChronicleFeedback).not.toHaveBeenCalled();
    click('[data-survey-rate="b1"]');
    click('#funRatingRow [data-rate="5"]');
    click("#submitFeedbackBtn");
    await vi.waitFor(() =>
      expect(cloud.addChronicleFeedback).toHaveBeenCalledWith("pod-a", "b1", {
        fun: 5,
        accuracy: null,
        bestMoment: "",
      }),
    );
  });

  it("opens the battles to rate in the notice's pod, even when another pod is active", async () => {
    podId = "pod-b";
    vi.mocked(cloud.loadAllChronicles).mockResolvedValue([
      entry({ id: "b9", createdAt: Date.now() }),
    ]);
    emit("chronicles:surveys", { podId: "pod-a", heading: "Friday Pod" });
    await vi.waitFor(() =>
      expect(document.querySelector("[data-survey-rate='b9']")).not.toBeNull(),
    );
    expect(cloud.loadAllChronicles).toHaveBeenLastCalledWith("pod-a");
    expect(document.querySelector("#tadOverlay")!.textContent).toContain("Friday Pod");
    click('[data-survey-rate="b9"]');
    click("#skipFeedbackBtn");
    await vi.waitFor(() =>
      expect(document.querySelector("#tadOverlay")!.textContent).toContain("nothing left to rate"),
    );
  });
  it("shows battles to rate above the collapsed journal and tells the bell how many are left", async () => {
    const pending = vi.fn();
    const off = on("chronicles:pending", pending);
    vi.mocked(cloud.loadAllChronicles).mockResolvedValue([entry({ id: "b1", createdAt: 5 })]);
    vi.spyOn(Date, "now").mockReturnValue(10);
    await refreshCloudChroniclesCache();
    const box = document.querySelector("#chroniclesSurveysArea #chroniclesSurveys");
    expect(box?.closest("details")).toBeNull();
    expect(pending).toHaveBeenLastCalledWith({ uid: "me", podId: "pod-a", count: 1, latestAt: 5 });
    click('[data-survey-skip="b1"]');
    expect(pending).toHaveBeenLastCalledWith({ uid: "me", podId: "pod-a", count: 0, latestAt: 0 });
    off();
    vi.restoreAllMocks();
  });

  it("after End gathering opens the list only when something is left to rate", async () => {
    vi.mocked(cloud.loadAllChronicles).mockResolvedValue([]);
    emit("chronicles:surveys", { podId: "pod-a", heading: "Friday", onlyIfPending: true });
    await vi.waitFor(() => expect(cloud.loadAllChronicles).toHaveBeenLastCalledWith("pod-a"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(document.querySelector("#tadOverlay")).toBeNull();
  });
});
