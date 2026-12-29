// Gives the deck tiles (src/ui/deck-art.ts) their colours and artists. Their pictures come the way avatars'
// do (avatars.ts), which asks for all the cards that come on screen together at once.
import { normalizeName, normalizeSplitName } from "../cards/lookup";
import { setDeckArtSource } from "../ui/deck-art";
import { artCredit } from "./card-art";
import { isDbReady, lookupIndexes } from "./card-data";

function identity(name: string): string | undefined {
  if (!isDbReady()) return undefined;
  const { byExactName, byFrontFaceName } = lookupIndexes();
  const card =
    byExactName.get(normalizeName(name)) ??
    byExactName.get(normalizeSplitName(name)) ??
    byFrontFaceName.get(normalizeName(name));
  return card ? card.ci || "" : undefined;
}

export const connectDeckArt = (): void => setDeckArtSource({ identity, credit: artCredit });
