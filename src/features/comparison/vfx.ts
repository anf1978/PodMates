// Comparison entrance effects: restarts the CSS entrances (comparison-vfx.css) each time results
// show, and counts the Table Alignment numbers up once they come into view (src/ui/count-up.ts).
import { countUpsIn, replayClass } from "../../ui/count-up";

/** Replays the entrances under `host` and starts the count-ups. Returns a cleanup. */
export function reveal(host: HTMLElement): () => void {
  replayClass(host, "cmp-reveal");
  return countUpsIn(host, "cmp-counting");
}
