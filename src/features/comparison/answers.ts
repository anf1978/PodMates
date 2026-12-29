// What each closed panel of the battle results says beside its heading, so the table can be read at a glance.
import { analyzePaceInteractionRisks, AXES, type TableState } from "./state";

export function panelAnswers(state: TableState): Record<string, string> {
  const { decks } = state;
  const top = decks[0]!;
  const gaps = AXES.map((axis) => {
    const scores = decks.map((d) => d.scores[axis.key]);
    return { label: axis.label, gap: Math.max(...scores) - Math.min(...scores) };
  }).sort((a, b) => b.gap - a.gap);
  const risks = analyzePaceInteractionRisks(decks).length;
  return {
    pvAlignment: `${state.label} · spread ${state.spread.toFixed(1)}`,
    pvSeats: `Strongest: ${top.playerName || top.commanderLabel}, Spark ${top.commandSpark.toFixed(1)}`,
    pvDiffer:
      gaps[0]!.gap >= 0.5
        ? `Widest gap: ${gaps[0]!.label}, ${gaps[0]!.gap.toFixed(1)} points`
        : "Very alike on every axis",
    pvPace: risks ? `${risks} thing${risks === 1 ? "" : "s"} to watch` : "Similar pace",
    pvShapes: `${decks.length} radar${decks.length === 1 ? "" : "s"}`,
  };
}
