import { expect, it, vi } from "vitest";

const art = vi.hoisted(() => ({
  fetchCardImagesBatch: vi.fn(async () => ({
    urlMap: new Map([["Krenko", "url"]]),
    notFound: [],
  })),
}));
vi.mock("./card-art.ts", () => art);
vi.mock("./cloud/members.ts", () => ({}));
import { avatarArt } from "../ui/avatar";
import { connectAvatarArt } from "./avatars";

it("asks for art shown together in one request, quietly", async () => {
  connectAvatarArt();
  expect(await Promise.all([avatarArt("Krenko"), avatarArt("Atraxa")])).toEqual(["url", null]);
  expect(art.fetchCardImagesBatch).toHaveBeenCalledOnce();
  expect(art.fetchCardImagesBatch).toHaveBeenCalledWith(["Krenko", "Atraxa"], "art_crop", false);
});
