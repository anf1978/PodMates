// Offers to resume a Mana Maelstrom, War of the Guilds or Table mode game that was going when the app was closed.
import { resumeGuildsGame } from "../features/guilds";
import { resumeMaelstromGame } from "../features/maelstrom";
import { on } from "../services/events";
import { forgetGame, savedGames, type GameKind, type SavedGame } from "../services/saved-games";
import { showActionConfirmModal } from "../ui/confirm";
import { render } from "../ui/html";
import { resumeBars } from "../ui/resume-bar";
import { showToast } from "../ui/toast";
import { resumeTable } from "./table-mode";

const GAMES: Record<GameKind, { name: string; open: (key: string) => Promise<boolean> }> = {
  maelstrom: { name: "Mana Maelstrom", open: resumeMaelstromGame },
  guilds: { name: "War of the Guilds", open: resumeGuildsGame },
  table: { name: "Table mode", open: resumeTable },
};

async function resume(game: SavedGame): Promise<void> {
  if (await GAMES[game.kind].open(game.key)) return;
  forgetGame(game.kind, game.key);
  showToast(`That ${GAMES[game.kind].name} game can't be opened any more.`);
}

const area = document.getElementById("resumeGameArea");
if (area) {
  const draw = (): void => {
    render(
      resumeBars(
        savedGames().map((game) => ({
          name: GAMES[game.kind].name,
          detail: game.title || "Your table",
          resume: () => void resume(game),
          discard: () =>
            showActionConfirmModal(
              `End this ${GAMES[game.kind].name} game? It can't be brought back.`,
              "End game",
              () => forgetGame(game.kind, game.key),
              null,
              "Keep it",
            ),
        })),
      ),
      area,
    );
  };
  on("games:changed", draw);
  draw();
}
