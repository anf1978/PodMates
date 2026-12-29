// Public engine API. Everything here is pure: pass an EngineContext for any card,
// Spellbook or win-rate data.
export { createEngineContext } from "./context.ts";
export type {
  CommanderTierRecord,
  EngineContext,
  EngineInputs,
  SpellbookIndex,
  SpellbookSnapshot,
} from "./context.ts";
export { analyzeDeck } from "./analyze.ts";
export type { DeckAnalysis, DeckTallies } from "./analyze-tallies.ts";
export { buildSpellbookIndex } from "./combos.ts";
export {
  detectCommander,
  guessCommander,
  parseCommanderField,
  resolveCommanderName,
} from "./commanders.ts";
export { detectWinCondition } from "./win-condition.ts";
export { scoreSpeed, SPEED_WIN_TURN_BASELINE, winSpeedPoints } from "./axes/speed.ts";
export { scoreConsistency } from "./axes/consistency.ts";
export { scoreVersatility } from "./axes/versatility.ts";
export { scoreDisruption } from "./axes/disruption.ts";
export { scorePowerLevel } from "./axes/power-level.ts";
export { OPENING_HAND_GAMES, simulateOpeningHands } from "./opening-hand/index.ts";
export type { OpeningHandStats } from "./opening-hand/index.ts";
export {
  MATCHUP_GAMES,
  buildMatchDeck,
  createMatchupRun,
  simulateMatchup,
} from "./matchup/index.ts";
export { measureCommanderReliance } from "./matchup/commander-reliance.ts";
export type { CommanderReliance } from "./matchup/commander-reliance.ts";
export { cardAnswers, PRECON_TYPICAL_ANSWERS, readAnswers } from "./answers.ts";
export type { AnswerCoverage, AnswerKind } from "./answers.ts";
export type {
  MatchDeck,
  MatchupResult,
  MatchupRun,
  SideSummary,
  WinMethod,
} from "./matchup/index.ts";
export { measureWinSpeed } from "./matchup/win-speed.ts";
export type { WinSpeed } from "./matchup/win-speed.ts";
export {
  computeAxisPercentile,
  computeSparkPercentile,
  computeTierPlacement,
  describeTierPlacement,
  referenceSetSummary,
} from "./reference.ts";
export type { ReferenceSet } from "./reference.ts";
export {
  computeArchetypeMatch,
  computeManaBaseBenchmark,
  computeStaplesDeviation,
} from "./benchmarks.ts";
export type {
  ArchetypeMatch,
  ManaBaseBaseline,
  ManaBaseBenchmark,
  PreconFingerprint,
  SampleDeckMeta,
  StaplesBaseline,
} from "./benchmarks.ts";
