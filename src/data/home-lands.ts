// The full-art basic lands a player can put behind the page (160): each set's Plains, Island, Swamp, Mountain and
// Forest, by Scryfall card id. A printing's id never changes. Set ids are saved on players' devices: add sets, never
// rename one.
export type LandColor = "W" | "U" | "B" | "R" | "G";
export const LAND_COLORS: readonly LandColor[] = ["W", "U", "B", "R", "G"];
export const LAND_NAMES: Readonly<Record<LandColor, string>> = {
  W: "Plains",
  U: "Island",
  B: "Swamp",
  R: "Mountain",
  G: "Forest",
};

export interface LandSet {
  id: string;
  name: string;
  artist: string;
  lands: Readonly<Record<LandColor, string>>;
}

export const LAND_SETS: readonly LandSet[] = [
  {
    id: "unhinged",
    name: "Unhinged",
    artist: "John Avon",
    lands: {
      W: "1d7dba1c-a702-43c0-8fca-e47bbad4a00f",
      U: "0c4eaecf-dd4c-45ab-9b50-2abe987d35d4",
      B: "8365ab45-6d78-47ad-a6ed-282069b0fabc",
      R: "42232ea6-e31d-46a6-9f94-b2ad2416d79b",
      G: "19e71532-3f79-4fec-974f-b0e85c7fe701",
    },
  },
  {
    id: "unstable",
    name: "Unstable",
    artist: "John Avon",
    lands: {
      W: "7a2c8b8e-2e28-4f10-b04f-9b313c60c0bb",
      U: "105b2118-b22c-4ef5-bac7-836db4b8b9ee",
      B: "f108b0fb-420a-422d-ae85-9a99c0f73169",
      R: "44c1a862-00fc-4e79-a83a-289fef81503a",
      G: "f8772631-d4a1-440d-ac89-ac6659bdc073",
    },
  },
  {
    id: "unglued",
    name: "Unglued",
    artist: "Christopher Rush, Daren Bader, Mark Zug, Tom Wänerstrand and Terese Nielsen",
    lands: {
      W: "cb382733-ff3d-43e2-9b1e-efa2f7c28173",
      U: "547f89f2-30a0-493a-914e-6251d2574099",
      B: "69384f97-3333-4aa7-bc4f-928ba49a2c80",
      R: "8e3c2e1a-181e-4275-ad09-51c9de039d32",
      G: "b3ed8a17-ce32-4100-8ffc-fb8af1c35142",
    },
  },
  {
    id: "unsanctioned",
    name: "Unsanctioned",
    artist: "Adam Paquette",
    lands: {
      W: "2296cffa-be1f-49af-aaca-3166e7043de0",
      U: "96ad5cbb-b64e-4e18-9aa0-ac076d4b2448",
      B: "1b1d4996-ed4e-4818-a9ec-f5d8ee84ad26",
      R: "737ac24f-a47b-486c-89df-3e3eaf495ff5",
      G: "12a035fe-8847-4678-84f7-01bac77ae011",
    },
  },
  {
    id: "unfinity",
    name: "Unfinity",
    artist: "Adam Paquette",
    lands: {
      W: "c453d1ea-9a42-4ccb-9391-eec122025647",
      U: "1d018af9-dd14-46fa-8fd5-226defc9698f",
      B: "46a6375e-9477-4871-8a15-02439f3f6f34",
      R: "3d6da8eb-31b0-48c1-9ad9-552827967f91",
      G: "5dda1113-352c-471a-a7e0-a9a3cb3f19c5",
    },
  },
  {
    id: "unfinity-orbits",
    name: "Unfinity from orbit",
    artist: "Adam Paquette",
    lands: {
      W: "82283c22-9b64-4f41-a5bb-aeb737eee5c9",
      U: "15303b22-ddf0-488d-b07e-a118f35ef00f",
      B: "f3c850b9-d014-4cd1-8ffd-361ed4fe1e6d",
      R: "9e1170a5-e5bb-4b86-8718-f75eec679b4e",
      G: "f1488e6b-f677-44c5-8ff3-6a2f9bdb28c2",
    },
  },
];
