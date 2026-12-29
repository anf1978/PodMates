// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from "vitest";
import type { LandingGathering } from "./state";

vi.mock("../../services/cloud/gatherings", () => ({}));
vi.mock("../../services/cloud/activity", () => ({}));
vi.mock("../../services/cloud/session", () => ({}));
import { render } from "../../ui/html";
import { paintOpenGatherings } from "./landing";
import { chairAt, tableView } from "./table-view";

const seat = (
  uid: string,
  commander = "",
  rsvp: "accepted" | "invited" | "declined" = "accepted",
) => ({
  uid,
  displayName: uid,
  rsvp,
  deck: commander ? { commander, list: "1 Island" } : null,
});
const night: LandingGathering = {
  id: "g",
  podId: "p",
  podName: "Crew",
  title: "<Friday>",
  hostUid: "host",
  status: "live",
  createdAt: Date.now(),
  seats: {
    "0": seat("host", "Krenko"),
    "1": seat("me", "", "invited"),
    "2": seat("gone", "Atraxa", "declined"),
  },
};
/** A fresh container: lit keeps its own markers in the one it renders into. */
const page = () => document.body.appendChild(document.createElement("div"));
afterEach(() => document.body.replaceChildren());

it("seats everyone who is coming round the table and counts their decks", () => {
  render(tableView(night), page());
  expect(document.querySelectorAll(".g-chair")).toHaveLength(2);
  expect(document.querySelector(".g-table-top")!.textContent!.trim()).toBe("1 of 2decks ready");
  expect(document.querySelectorAll(".g-chair pm-art")).toHaveLength(1);
  expect(chairAt(0, 4)).toEqual({ left: "50%", top: "84%" });
  expect(chairAt(2, 4)).toEqual({ left: "50%", top: "16%" });
});

it("shows a live night, an invitation and the host's own wait as banners", () => {
  const host = page();
  const open = vi.fn(async () => {});
  const proposed = { ...night, id: "h", status: "proposed" as const };
  paintOpenGatherings(host, [night, proposed], "me", open);
  const [live, invited] = [...document.querySelectorAll(".g-night")];
  expect(live!.textContent).toContain("Live now");
  expect(live!.querySelector("h3")!.textContent).toBe("<Friday>");
  live!.querySelector<HTMLButtonElement>("[data-open-gathering='p|g']")!.click();
  expect(open).toHaveBeenCalledWith("p", "g");
  expect(invited!.querySelectorAll("[data-rsvp]")).toHaveLength(2);
  paintOpenGatherings(host, [proposed], "host", open);
  expect(document.querySelector(".g-night")!.textContent).toContain("1 of 2 confirmed");
});
