// The symbols a player can choose as their avatar: our own drawings (no Wizards' mana or guild symbols),
// one even-odd path each on a 24 by 24 grid. Accounts store the id, so never rename or remove one.

export interface AvatarSymbol {
  id: string;
  name: string;
  path: string;
}

const n = (value: number): string => String(Math.round(value * 100) / 100);
const dot = (x: number, y: number, r: number): string =>
  `M${n(x - r)} ${n(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
/** A polygon given as [distance from the centre, degrees clockwise from the top] corners. */
const around = (corners: readonly (readonly [number, number])[]): string =>
  `M${corners
    .map(([r, deg]) => {
      const a = (deg * Math.PI) / 180;
      return `${n(12 + r * Math.sin(a))} ${n(12 - r * Math.cos(a))}`;
    })
    .join("L")}z`;
const spin = (count: number, shape: (deg: number) => string): string =>
  Array.from({ length: count }, (_, i) => shape((i * 360) / count)).join("");

export const AVATAR_SYMBOLS: readonly AvatarSymbol[] = [
  // Beasts
  {
    id: "wolf",
    name: "Wolf",
    path: "M3 2l5 4.5h8L21 2l.5 9-3.5 5-4 5.5h-4L6 16l-3.5-5zM6.5 10.5l4 2.2-1.2 1.5zM17.5 10.5l-4 2.2 1.2 1.5zM10.5 18h3L12 20z",
  },
  {
    id: "cat",
    name: "Cat",
    path: "M3.5 2.5l5 3.5a12 12 0 0 1 7 0l5-3.5v10c0 5-3.5 9-8.5 9s-8.5-4-8.5-9zM6.8 11.5l3.7 1.8c-1.5 1.5-3.7.7-3.7-1.8zM17.2 11.5l-3.7 1.8c1.5 1.5 3.7.7 3.7-1.8zM10.8 16.5h2.4L12 18z",
  },
  {
    id: "rabbit",
    name: "Rabbit",
    path: `M8 1.5c2 0 3 3.5 3 7h2c0-3.5 1-7 3-7 2.5 0 2.5 5 .5 8.5A7 7 0 1 1 7.5 10C5.5 6.5 5.5 1.5 8 1.5z${dot(9.3, 14.5, 1.1)}${dot(14.7, 14.5, 1.1)}M11 17.5h2l-1 1.3z`,
  },
  {
    id: "owl",
    name: "Owl",
    path: `M4 2.5c2.5 2 5 2 8 2s5.5 0 8-2c1 6 1 19-8 19.5C3 21.5 3 8.5 4 2.5z${dot(8.6, 10, 2.7)}${dot(15.4, 10, 2.7)}${dot(8.6, 10, 1.1)}${dot(15.4, 10, 1.1)}M12 12l1.4 2.2L12 16.5l-1.4-2.3z`,
  },
  {
    id: "raven",
    name: "Raven",
    path: `M22.5 7l-4-1.5c-1-2.5-4.5-3-6.5-.5-2 2.5-4 4.5-10.5 7l3 .8-2.5 2.2c5 2 8 2.5 10.5 2L11 22h2l1.7-5.5c3.3-1.5 4.8-4.5 4.6-8z${dot(15.6, 6.8, 0.9)}`,
  },
  {
    id: "fish",
    name: "Fish",
    path: `M1.5 12c3-5 7-7 11-7 3.5 0 5.5 2.5 6.5 4.5L22.5 6c-.8 4-.8 8 0 12L19 14.5c-1 2-3 4.5-6.5 4.5-4 0-8-2-11-7z${dot(7.2, 10.7, 1.2)}M11.5 8.5c1.5 2.3 1.5 4.7 0 7 3-1.5 3-5.5 0-7z`,
  },
  {
    id: "butterfly",
    name: "Butterfly",
    path: `M12 8.5C11 4 7 2 2.5 3 2 8 4 12 8 12.5 5 13.5 4 17 6 20.5c3 1 5-2 6-6 1 4 3 7 6 6 2-3.5 1-7-2-8 4-.5 6-4.5 5.5-9.5C17 2 13 4 12 8.5z${dot(6.5, 7.2, 1.4)}${dot(17.5, 7.2, 1.4)}`,
  },
  {
    id: "paw",
    name: "Paw",
    path: `M12 11.5c3 0 6.5 4 6.5 7 0 2-1.5 3-3.3 3-1.2 0-2-.6-3.2-.6s-2 .6-3.2.6c-1.8 0-3.3-1-3.3-3 0-3 3.5-7 6.5-7z${dot(4.2, 11, 2.2)}${dot(9, 6, 2.5)}${dot(15, 6, 2.5)}${dot(19.8, 11, 2.2)}`,
  },
  {
    id: "claws",
    name: "Claws",
    path: "M4.5 2c3.5 6 3.5 12-.5 20 6-6 7-14 .5-20zM11 2c3.5 6 3.5 12-.5 20 6-6 7-14 .5-20zM17.5 2c3.5 6 3.5 12-.5 20 6-6 7-14 .5-20z",
  },
  {
    id: "wings",
    name: "Wings",
    path: "M1.5 3c6.5 0 10 3 10.5 9 .5-6 4-9 10.5-9-.3 3-1.3 5-3.3 6-.2 2-1.2 3.5-3.2 4 0 2.5-2 4.5-4 8-2-3.5-4-5.5-4-8-2-.5-3-2-3.2-4-2-1-3-3-3.3-6z",
  },
  // People and arms
  {
    id: "helm",
    name: "Helm",
    path: "M2 2c.3 5 2 7.5 4.5 8 .5-3 2.5-5 5.5-5s5 2 5.5 5C20 9.5 21.7 7 22 2c2 7 0 11-4.5 12v5L14 22v-6.5h-4V22l-3.5-3v-5C2 13 0 9 2 2z",
  },
  {
    id: "hat",
    name: "Wizard's hat",
    path: "M12.5 1.5l6 3.3-3 .4L18 15c-4-1-8-1-12 0zM1.5 19c4-3.5 17-3.5 21 0-4 4-17 4-21 0zM11 9l.7 1.5 1.6.2-1.2 1 .3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1 1.6-.2z",
  },
  { id: "crown", name: "Crown", path: "M2 6.5l5 4 5-7.5 5 7.5 5-4L20 18H4zM4 19.5h16V22H4z" },
  {
    id: "skull",
    name: "Skull",
    path: `M12 2C6.5 2 3 5.8 3 10.5c0 3 1.5 5.2 3.5 6.5v3A1.5 1.5 0 0 0 8 21.5h8a1.5 1.5 0 0 0 1.5-1.5v-3c2-1.3 3.5-3.5 3.5-6.5C21 5.8 17.5 2 12 2z${dot(8.3, 11, 2.3)}${dot(15.7, 11, 2.3)}M12 14l1.5 3h-3z`,
  },
  {
    id: "ghost",
    name: "Ghost",
    path: `M12 2a8 8 0 0 0-8 8v12l2.7-2.5L9.3 22l2.7-2.5 2.7 2.5 2.6-2.5L20 22V10a8 8 0 0 0-8-8z${dot(9, 10, 1.7)}${dot(15, 10, 1.7)}`,
  },
  {
    id: "sword",
    name: "Sword",
    path: "M22 2l-1 5.5L10.7 17.7l-4.4-4.4L16.5 3zM4.3 12.5l7.2 7.2-1.7 1.7-2.4-2.4L4.3 22 2 19.7 5 16.6l-2.4-2.4z",
  },
  {
    id: "axe",
    name: "Axe",
    path: "M11 2h2.5v3c3-2.5 5.5-2.7 8-2-1 4-1 7 0 11-2.5.7-5 .5-8-2v10H11V12c-1.5 1.2-3 1.8-4.5 2 .8-2 .8-7 0-9 1.5.2 3 .8 4.5 2z",
  },
  {
    id: "hammer",
    name: "Hammer",
    path: "M4 2.5h12.5L20.5 6v5H4zM10 12.5h4V22h-4z",
  },
  {
    id: "shield",
    name: "Shield",
    path: "M12 1.5l8.5 3V11c0 5.5-3.5 9-8.5 11.5C7 20 3.5 16.5 3.5 11V4.5zM12 5v13.7c3.3-2 5.3-4.4 5.3-7.7V6.8z",
  },
  {
    id: "tower",
    name: "Tower",
    path: "M4 2h3.5v2.5H10V2h4v2.5h2.5V2H20v7l-2 2v11h-4v-4a2 2 0 0 0-4 0v4H6V11L4 9z",
  },
  // Wild things
  { id: "bolt", name: "Lightning", path: "M13.5 2 5 13.5h5.5L9.5 22 19 9.8h-6z" },
  {
    id: "flame",
    name: "Flame",
    path: "M12.5 1.5c.5 4.5 6.5 6.5 6.5 13a7 7 0 0 1-14 0c0-2.5 1.2-4.3 2.5-5.5.2 1.7.8 2.5 1.7 2.8C8.7 8 9.5 4.5 12.5 1.5zM12.3 13c-1.5 1.5-2.8 2.5-2.8 4.5a2.5 2.5 0 0 0 5 0c0-2-1.7-2.7-2.2-4.5z",
  },
  { id: "drop", name: "Drop", path: "M12 2c4 5.5 7 8.8 7 13a7 7 0 0 1-14 0c0-4.2 3-7.5 7-13z" },
  {
    id: "wave",
    name: "Wave",
    path: "M1 15C4.5 15 5 5 12.5 5c4 0 7 2.5 7 5.5 0 2-1.5 3.5-3.5 3.5-1.5 0-2.7-1-2.7-2.3-3 1.3-1.3 6.3 4.2 6.3 2.2 0 4-.6 5.5-1.7V21H1z",
  },
  {
    id: "snowflake",
    name: "Snowflake",
    path: spin(6, (d) =>
      around([
        [1.2, d - 50],
        [6, d - 9],
        [7.6, d - 26],
        [8.8, d - 20],
        [7.8, d - 7],
        [10.8, d - 5],
        [10.8, d + 5],
        [7.8, d + 7],
        [8.8, d + 20],
        [7.6, d + 26],
        [6, d + 9],
        [1.2, d + 50],
      ]),
    ),
  },
  {
    id: "leaf",
    name: "Leaf",
    path: "M21 2.5C9.5 2.5 4 8 4 14.5c0 1.7.5 3 1.2 4.2L3 21.5 4.7 23l2.3-2.7C15.5 21.5 21 14 21 2.5zM16.5 7C12 9.5 9 12.5 7.2 17 11 14.5 14 11.5 16.5 7z",
  },
  {
    id: "tree",
    name: "Tree",
    path: "M12 1.5a6 6 0 0 0-5.7 4A5 5 0 0 0 6 15.5h4.5V19l-3 3h9l-3-3v-3.5H18a5 5 0 0 0-.3-10 6 6 0 0 0-5.7-4z",
  },
  {
    id: "mushroom",
    name: "Mushroom",
    path: `M12 2.5c-6 0-10 4-10 10h20c0-6-4-10-10-10zM9 14h6l1 5.5a2.2 2.2 0 0 1-2.2 2.5h-3.6A2.2 2.2 0 0 1 8 19.5z${dot(8, 8.5, 1.5)}${dot(13.5, 6, 1.2)}${dot(17, 9.8, 1.3)}`,
  },
  {
    id: "clover",
    name: "Clover",
    path: "M12 11C9 10 7 8 7.5 5.5S11 2.5 12 5c1-2.5 4-2 4.5.5S15 10 12 11zM11 12c-1 3-3 5-5.5 4.5S2.5 13 5 12c-2.5-1-2-4 .5-4.5S10 9 11 12zM13 12c1-3 3-5 5.5-4.5S21.5 11 19 12c2.5 1 2 4-.5 4.5S14 15 13 12zM11.5 13h1.2c0 4 1 6.5 3 8.5l-2 .8c-1.7-2.3-2.3-5-2.2-9.3z",
  },
  {
    id: "mountain",
    name: "Mountain",
    path: "M1 20.5 9 5l4.2 7.5 2.3-3.5 7.5 11.5zM9 8.7 6.7 13l1.5 1L9.5 13l1.7 1z",
  },
  // Sky
  {
    id: "sun",
    name: "Sun",
    path:
      dot(12, 12, 5) +
      spin(8, (d) =>
        around([
          [6.5, d - 15],
          [10.8, d],
          [6.5, d + 15],
        ]),
      ),
  },
  { id: "moon", name: "Moon", path: "M14.5 2a10.2 10.2 0 1 0 7.5 13.5A9.5 9.5 0 0 1 14.5 2z" },
  {
    id: "star",
    name: "Star",
    path: "m12 2 2.9 6.4 7 .7-5.2 4.7 1.5 6.9-6.2-3.6-6.2 3.6 1.5-6.9L2.1 9.1l7-.7z",
  },
  {
    id: "eye",
    name: "Eye",
    path: `M12 4.5C6 4.5 2.5 9.5 1.3 12c1.2 2.5 4.7 7.5 10.7 7.5S21.5 14.5 22.7 12C21.5 9.5 18 4.5 12 4.5z${dot(12, 12, 4.5)}${dot(12, 12, 2)}`,
  },
  {
    id: "planet",
    name: "Planet",
    path: "M12 5.5a6.5 6.5 0 0 1 6.3 5L6.5 15.5A6.5 6.5 0 0 1 12 5.5zM7.8 17l10.7-4.5A6.5 6.5 0 0 1 7.8 17zM4.5 13C1.5 15.5.7 17.5 1.5 18.7c1.3 2 6.5 1 12-1.5s9.7-6.2 8.7-8.2c-.5-1.2-2.3-1.5-4.7-1l1 1.7c1.3-.2 2-.1 2.1.2.3.8-3 3.7-7.8 5.8s-9.3 2.7-9.7 1.9c-.1-.4.7-1.5 2-2.6z",
  },
  // Curios
  {
    id: "potion",
    name: "Potion",
    path: "M8.5 2h7v2.3h-1.2V9l5.4 9.3A2.5 2.5 0 0 1 17.5 22h-11a2.5 2.5 0 0 1-2.2-3.7L9.7 9V4.3H8.5zM9.7 13l-2 3.5h8.6l-2-3.5z",
  },
  {
    id: "book",
    name: "Spellbook",
    path: "M11 5.5C8.5 4 5.5 3.5 1.5 3.5v15c4 0 7 .5 9.5 2zM13 5.5c2.5-1.5 5.5-2 9.5-2v15c-4 0-7 .5-9.5 2z",
  },
  {
    id: "gem",
    name: "Gem",
    path: "M7 3h10l5 6-10 12.5L2 9zM8.8 10.2 12 17.5l3.2-7.3zM9 8.5h6L12 5z",
  },
  {
    id: "hourglass",
    name: "Hourglass",
    path: "M5 2h14v3c0 3.5-2.5 5.5-5 7 2.5 1.5 5 3.5 5 7v3H5v-3c0-3.5 2.5-5.5 5-7-2.5-1.5-5-3.5-5-7zM8 19.3h8c-.5-1.8-2-3-4-4.3-2 1.3-3.5 2.5-4 4.3z",
  },
  {
    id: "die",
    name: "Twenty-sided die",
    path: "M12 1.5l9.2 5.2v10.6L12 22.5l-9.2-5.2V6.7zM12 6.5l-5.5 9.5h11zM12 9.5l2.9 5H9.1z",
  },
  {
    id: "tankard",
    name: "Tankard",
    path: "M4 8V6a2.5 2.5 0 0 1 3.5-2.3 3.5 3.5 0 0 1 6 0A2.5 2.5 0 0 1 16.5 6v2H19a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3h-2.5v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM16.5 10.5v5h2a1 1 0 0 0 1-1v-3a1 1 0 0 0-1-1zM7 11v7.5h1.7V11zM11.7 11v7.5h1.7V11z",
  },
  {
    id: "cog",
    name: "Cog",
    path:
      around(
        Array.from({ length: 8 }, (_, i) => i * 45).flatMap(
          (d) =>
            [
              [7.8, d - 16],
              [10.7, d - 10],
              [10.7, d + 10],
              [7.8, d + 16],
            ] as const,
        ),
      ) + dot(12, 12, 3.5),
  },
];
