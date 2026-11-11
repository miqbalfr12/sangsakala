import { targetFaceRegistry } from "../target-faces/registry";
import { TargetFaceType } from "../target-faces/types";
import {
  MultiParticipantShootoffInput,
  MultiParticipantShootoffResult,
  ResolvedRankItem,
  ShootoffAduanInput,
  ShootoffAduanResult,
} from "./types";

/**
 * Parsing nilai tembakan shoot-off secara dinamis sesuai strategi target face.
 * Inner ten ('+' atau 'X') otomatis bernilai:
 * - 6 poin pada RING_6
 * - 5 poin pada RING_5
 * - 10 poin pada MEGA_MENDUNG
 * - 2 poin pada BANDULAN (jika diinput kepala)
 */
export function parseNumericShootoff(
  raw: string | number,
  targetFaceType?: TargetFaceType | string | null
): number {
  if (typeof raw === "number") return raw;
  const s = String(raw ?? "").trim();
  if (!s) return 0;
  const strategy = targetFaceRegistry.get(targetFaceType);
  const arrow = strategy.parseArrow(s);
  return arrow.val;
}

/**
 * Evaluasi Shootoff Babak Aduan (Head-to-Head 1-on-1: Atlet A vs Atlet B)
 */
export function evaluateAduanShootoff(input: ShootoffAduanInput): ShootoffAduanResult {
  const numA = parseNumericShootoff(input.scoreA, input.targetFaceType);
  const numB = parseNumericShootoff(input.scoreB, input.targetFaceType);

  // Jika nilai skor berbeda, pemenang mutlak dari skor tertinggi
  if (numA > numB) {
    return {
      winner: "A",
      scoreA: numA,
      scoreB: numB,
      isClosestWin: false,
      reason: `Atlet A menang dengan skor shoot-off ${numA} vs ${numB}`,
    };
  }

  if (numB > numA) {
    return {
      winner: "B",
      scoreA: numA,
      scoreB: numB,
      isClosestWin: false,
      reason: `Atlet B menang dengan skor shoot-off ${numB} vs ${numA}`,
    };
  }

  // Jika nilai skor sama, pemenang ditentukan oleh panah terdekat ke titik pusat (Closest)
  if (input.shootoffClosest === "A") {
    return {
      winner: "A",
      scoreA: numA,
      scoreB: numB,
      isClosestWin: true,
      reason: `Skor shoot-off seri (${numA} - ${numB}). Atlet A menang jarak fisik panah terdekat ke pusat`,
    };
  }

  if (input.shootoffClosest === "B") {
    return {
      winner: "B",
      scoreA: numA,
      scoreB: numB,
      isClosestWin: true,
      reason: `Skor shoot-off seri (${numA} - ${numB}). Atlet B menang jarak fisik panah terdekat ke pusat`,
    };
  }

  // Masih seri dan belum ada penentuan panah terdekat
  return {
    winner: "TIED",
    scoreA: numA,
    scoreB: numB,
    isClosestWin: false,
    reason: `Skor shoot-off seri (${numA} - ${numB}). Memerlukan penentuan panah terdekat (closest) atau tembakan ulang`,
  };
}

/**
 * Menyelesaikan Peringkat Kelompok Seri (Multi-Participant Shootoff)
 * Digunakan pada Kualifikasi dan Eliminasi saat 2, 3, 4, atau lebih atlet memperebutkan peringkat tertentu.
 *
 * Contoh: 4 orang memperebutkan rank 9, 10, 11, 12 dengan skor SO [6, 3, 3, 2]
 * Orang dengan skor 3 yang isClosest: true otomatis menjadi rank 10, yang lain rank 11.
 */
export function resolveTiedGroupRankings(
  startRank: number,
  items: MultiParticipantShootoffInput[],
  targetFaceType?: TargetFaceType | string | null
): MultiParticipantShootoffResult {
  // Parsing nilai numerik untuk perbandingan sesuai target face aktif
  const mapped = items.map((item) => ({
    ...item,
    parsedScore: parseNumericShootoff(item.shootoffScore, targetFaceType),
    isClosest: !!item.isClosest,
  }));

  // Urutkan: Skor SO desc -> Closest true unggul
  mapped.sort((a, b) => {
    if (b.parsedScore !== a.parsedScore) {
      return b.parsedScore - a.parsedScore;
    }
    if (a.isClosest !== b.isClosest) {
      return a.isClosest ? -1 : 1; // isClosest true menang (naik ke atas)
    }
    return 0;
  });

  const resolvedRankings: ResolvedRankItem[] = [];
  const unresolvedParticipantIds: string[] = [];

  for (let i = 0; i < mapped.length; i++) {
    const current = mapped[i]!;
    const next = i < mapped.length - 1 ? mapped[i + 1] : null;

    resolvedRankings.push({
      participantId: current.participantId,
      rank: startRank + i,
      shootoffScore: String(current.shootoffScore),
      isClosest: current.isClosest,
    });

    // Deteksi jika masih ada atlet dengan skor sama dan keduanya tidak memiliki status isClosest yang membedakan
    if (next && next.parsedScore === current.parsedScore && next.isClosest === current.isClosest) {
      if (!unresolvedParticipantIds.includes(current.participantId)) {
        unresolvedParticipantIds.push(current.participantId);
      }
      if (!unresolvedParticipantIds.includes(next.participantId)) {
        unresolvedParticipantIds.push(next.participantId);
      }
    }
  }

  return {
    resolvedRankings,
    hasRemainingTie: unresolvedParticipantIds.length > 0,
    unresolvedParticipantIds,
  };
}
