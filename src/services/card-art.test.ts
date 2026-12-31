import { afterEach, expect, it, vi } from "vitest";
import { fetchCardImagesBatch, fetchCardImageUrl } from "./card-art";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("asks again after a failed lookup, but remembers a card that has no picture (173)", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(new Response("", { status: 429 }))
    .mockResolvedValueOnce(
      Response.json({
        name: "Sol Ring",
        image_uris: { normal: "https://cards.scryfall.io/a.jpg" },
      }),
    )
    .mockResolvedValue(new Response("", { status: 404 }));
  vi.stubGlobal("fetch", fetch);
  await expect(fetchCardImageUrl("Sol Ring")).resolves.toBeNull();
  await expect(fetchCardImageUrl("Sol Ring")).resolves.toBe("https://cards.scryfall.io/a.jpg");
  await expect(fetchCardImageUrl("Nope")).resolves.toBeNull();
  await expect(fetchCardImageUrl("Nope")).resolves.toBeNull();
  expect(fetch).toHaveBeenCalledTimes(3);
});

it("matches a picture to a name saved with curly apostrophes", async () => {
  const image = { normal: "https://cards.scryfall.io/y.jpg" };
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(
        Response.json({ data: [{ name: "Y'shtola, Night's Blessed", image_uris: image }] }),
      ),
  );
  const { urlMap, notFound } = await fetchCardImagesBatch(["Y’shtola, Night’s Blessed"]);
  expect(urlMap.get("Y’shtola, Night’s Blessed")).toBe(image.normal);
  expect(notFound).toEqual([]);
});
