import { targetFaceRegistry } from "../target-faces/registry";
import { ScoreMetrics, TargetFaceType } from "../target-faces/types";
import { ParticipantScoreRecord, TiedParticipantGroup } from "./types";

/**
 * Membandingkan dua metrik skor atlet berdasarkan profil target face
 */
export function compareScoreMetrics(
  a: ScoreMetrics,
  b: ScoreMetrics,
  targetFaceType?: TargetFaceType | null
): number {
  const strategy = targetFaceRegistry.get(targetFaceType);
  return strategy.compareTieBreaker(a, b);
}

/**
 * Mengurutkan daftar atlet kualifikasi/eliminasi berdasarkan total dan tie-breaker
 */
export function sortParticipantRankings(
  records: ParticipantScoreRecord[],
  targetFaceType?: TargetFaceType | null
): ParticipantScoreRecord[] {
  const strategy = targetFaceRegistry.get(targetFaceType);
  return [...records].sort((a, b) => strategy.compareTieBreaker(a.metrics, b.metrics));
}

/**
 * Mendeteksi kelompok atlet yang memiliki skor identik dan membutuhkan Shootoff
 */
export function detectTiedGroups(
  sortedRecords: ParticipantScoreRecord[],
  targetFaceType?: TargetFaceType | null
): TiedParticipantGroup[] {
  const strategy = targetFaceRegistry.get(targetFaceType);
  const tiedGroups: TiedParticipantGroup[] = [];

  let currentGroup: ParticipantScoreRecord[] = [];
  let startIndex = 0;

  for (let i = 0; i < sortedRecords.length; i++) {
    const current = sortedRecords[i]!;
    const next = i < sortedRecords.length - 1 ? sortedRecords[i + 1] : null;

    currentGroup.push(current);

    const isIdenticalToNext =
      next !== null &&
      next !== undefined &&
      strategy.compareTieBreaker(current.metrics, next.metrics) === 0;

    if (!isIdenticalToNext) {
      if (currentGroup.length > 1) {
        tiedGroups.push({
          startIndex,
          expectedRankStart: startIndex + 1,
          expectedRankEnd: startIndex + currentGroup.length,
          participants: [...currentGroup],
        });
      }
      currentGroup = [];
      startIndex = i + 1;
    }
  }

  return tiedGroups;
}
