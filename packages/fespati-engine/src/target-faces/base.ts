import { ArrowResult, ScoreMetrics } from "./types";

export function createEmptyArrowResult(): ArrowResult {
  return {
    val: 0,
    isPlus: false,
    jmlPlus: 0,
    jml10: 0,
    jml9: 0,
    jml8: 0,
    jml7: 0,
    jml6: 0,
    jml5: 0,
    jml4: 0,
    jml3: 0,
    jml2: 0,
    jml1: 0,
    jml0: 0,
    jmlMiss: 0,
  };
}

export function createEmptyScoreMetrics(): ScoreMetrics {
  return {
    total: 0,
    jmlPlus: 0,
    jml10: 0,
    jml9: 0,
    jml8: 0,
    jml7: 0,
    jml6: 0,
    jml5: 0,
    jml4: 0,
    jml3: 0,
    jml2: 0,
    jml1: 0,
    jml0: 0,
    jmlMiss: 0,
  };
}

export function normalizeRawArrow(raw: string | number): string {
  if (raw === null || raw === undefined) return "";
  return String(raw).trim().toUpperCase();
}
