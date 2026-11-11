import { ByeMatchEvaluation } from "./types";

/**
 * Evaluasi pertandingan babak aduan untuk mendeteksi kondisi BYE (menang tanpa lawan)
 */
export function evaluateByeMatch(
  participantAId?: string | null,
  participantBId?: string | null
): ByeMatchEvaluation {
  const hasA = !!participantAId;
  const hasB = !!participantBId;

  // Jika kedua atlet ada, pertandingan normal (bukan BYE)
  if (hasA && hasB) {
    return {
      isBye: false,
      hasOpponent: true,
      reason: "Pertandingan reguler (kedua atlet hadir)",
    };
  }

  // Jika Atlet A ada tapi B kosong (Menang BYE)
  if (hasA && !hasB) {
    return {
      isBye: true,
      winnerParticipantId: participantAId,
      hasOpponent: false,
      reason: "Menang BYE (Tanpa Lawan di Slot B)",
    };
  }

  // Jika Atlet B ada tapi A kosong (Menang BYE)
  if (!hasA && hasB) {
    return {
      isBye: true,
      winnerParticipantId: participantBId,
      hasOpponent: false,
      reason: "Menang BYE (Tanpa Lawan di Slot A)",
    };
  }

  // Kedua slot kosong
  return {
    isBye: false,
    hasOpponent: false,
    reason: "Kedua slot pertandingan belum terisi",
  };
}
