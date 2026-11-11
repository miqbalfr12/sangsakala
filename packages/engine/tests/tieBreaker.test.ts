import { describe, expect, it } from "vitest";
import {
  compareScoreMetrics,
  detectTiedGroups,
  evaluateAduanShootoff,
  resolveTiedGroupRankings,
  sortParticipantRankings,
} from "../src/tie-breaker";
import { createEmptyScoreMetrics } from "../src/target-faces/base";
import { ScoreMetrics } from "../src/target-faces/types";
import { ParticipantScoreRecord } from "../src/tie-breaker/types";

function createMetrics(partial: Partial<ScoreMetrics>): ScoreMetrics {
  const base = createEmptyScoreMetrics();
  for (const [k, v] of Object.entries(partial)) {
    if (v !== undefined) {
      base[k] = v;
    }
  }
  return base;
}

describe("Tie-Breaker Module", () => {
  describe("evaluateAduanShootoff (1-on-1 Head-to-Head)", () => {
    it("menentukan Atlet A menang jika skor tembakan lebih tinggi", () => {
      const res = evaluateAduanShootoff({
        scoreA: 6,
        scoreB: 5,
      });
      expect(res.winner).toBe("A");
      expect(res.isClosestWin).toBe(false);
      expect(res.scoreA).toBe(6);
      expect(res.scoreB).toBe(5);
    });

    it("menentukan Atlet B menang jika skor tembakan lebih tinggi", () => {
      const res = evaluateAduanShootoff({
        scoreA: "4",
        scoreB: "+", // '+' bernilai 6 pada default RING_6
      });
      expect(res.winner).toBe("B");
      expect(res.isClosestWin).toBe(false);
      expect(res.scoreB).toBe(6);
    });

    it("mengevaluasi '+' secara polimorfik sesuai jenis target face (Temuan Kang Iqbal)", () => {
      // Pada RING_5: '+' bernilai 5 poin, sehingga '+' vs 5 adalah SERI (5-5)
      const resRing5Tied = evaluateAduanShootoff({
        scoreA: "+",
        scoreB: "5",
        targetFaceType: "RING_5",
      });
      expect(resRing5Tied.winner).toBe("TIED");
      expect(resRing5Tied.scoreA).toBe(5);
      expect(resRing5Tied.scoreB).toBe(5);

      // Pada RING_6: '+' bernilai 6 poin, sehingga '+' mengalahkan 5 (6 vs 5)
      const resRing6 = evaluateAduanShootoff({
        scoreA: "+",
        scoreB: "5",
        targetFaceType: "RING_6",
      });
      expect(resRing6.winner).toBe("A");
      expect(resRing6.scoreA).toBe(6);
      expect(resRing6.scoreB).toBe(5);

      // Pada MEGA_MENDUNG: '+' bernilai 10 poin, sehingga mengalahkan 9
      const resMega = evaluateAduanShootoff({
        scoreA: "+",
        scoreB: "9",
        targetFaceType: "MEGA_MENDUNG",
      });
      expect(resMega.winner).toBe("A");
      expect(resMega.scoreA).toBe(10);
      expect(resMega.scoreB).toBe(9);
    });

    it("memecah seri menggunakan panah terdekat (shootoffClosest) jika skor identik", () => {
      const resA = evaluateAduanShootoff({
        scoreA: 6,
        scoreB: 6,
        shootoffClosest: "A",
      });
      expect(resA.winner).toBe("A");
      expect(resA.isClosestWin).toBe(true);

      const resB = evaluateAduanShootoff({
        scoreA: 5,
        scoreB: 5,
        shootoffClosest: "B",
      });
      expect(resB.winner).toBe("B");
      expect(resB.isClosestWin).toBe(true);
    });

    it("mengembalikan status TIED jika skor sama dan belum ada penentuan closest", () => {
      const res = evaluateAduanShootoff({
        scoreA: 5,
        scoreB: 5,
        shootoffClosest: null,
      });
      expect(res.winner).toBe("TIED");
      expect(res.isClosestWin).toBe(false);
    });
  });

  describe("resolveTiedGroupRankings (Multi-Participant Shootoff)", () => {
    it("menyelesaikan kasus 4 atlet memperebutkan peringkat 9..12 dengan tepat (Kasus Kang Iqbal)", () => {
      // 4 atlet memperebutkan rank 9, 10, 11, 12
      // Skor Shootoff:
      // Atlet 1: skor 6
      // Atlet 2: skor 3 (terdekat / closest)
      // Atlet 3: skor 3 (bukan terdekat)
      // Atlet 4: skor 2
      const items = [
        { participantId: "p3", shootoffScore: 3, isClosest: false },
        { participantId: "p1", shootoffScore: 6, isClosest: false },
        { participantId: "p4", shootoffScore: 2, isClosest: false },
        { participantId: "p2", shootoffScore: 3, isClosest: true },
      ];

      const result = resolveTiedGroupRankings(9, items);

      expect(result.hasRemainingTie).toBe(false);
      expect(result.unresolvedParticipantIds).toEqual([]);
      expect(result.resolvedRankings).toHaveLength(4);

      // Peringkat 9: p1 (skor 6)
      expect(result.resolvedRankings[0]).toEqual({
        participantId: "p1",
        rank: 9,
        shootoffScore: "6",
        isClosest: false,
      });

      // Peringkat 10: p2 (skor 3 & isClosest true)
      expect(result.resolvedRankings[1]).toEqual({
        participantId: "p2",
        rank: 10,
        shootoffScore: "3",
        isClosest: true,
      });

      // Peringkat 11: p3 (skor 3)
      expect(result.resolvedRankings[2]).toEqual({
        participantId: "p3",
        rank: 11,
        shootoffScore: "3",
        isClosest: false,
      });

      // Peringkat 12: p4 (skor 2)
      expect(result.resolvedRankings[3]).toEqual({
        participantId: "p4",
        rank: 12,
        shootoffScore: "2",
        isClosest: false,
      });
    });

    it("mendeteksi sisa seri jika ada skor identik dan keduanya tidak memiliki status isClosest", () => {
      const items = [
        { participantId: "p1", shootoffScore: 5 },
        { participantId: "p2", shootoffScore: 5 },
      ];

      const result = resolveTiedGroupRankings(1, items);
      expect(result.hasRemainingTie).toBe(true);
      expect(result.unresolvedParticipantIds).toEqual(["p1", "p2"]);
    });

    it("mengonversi skor '+' sesuai targetFaceType pada penyelesaian grup seri multi-peserta", () => {
      // Pada RING_5: '+' bernilai 5, sehingga unggul atas 4
      const items = [
        { participantId: "p1", shootoffScore: "4" },
        { participantId: "p2", shootoffScore: "+" },
      ];

      const result = resolveTiedGroupRankings(1, items, "RING_5");
      expect(result.hasRemainingTie).toBe(false);
      expect(result.resolvedRankings[0]?.participantId).toBe("p2");
      expect(result.resolvedRankings[0]?.rank).toBe(1);
      expect(result.resolvedRankings[1]?.participantId).toBe("p1");
      expect(result.resolvedRankings[1]?.rank).toBe(2);
    });
  });

  describe("compareScoreMetrics, sortParticipantRankings & detectTiedGroups", () => {
    it("membandingkan skor dua atlet secara langsung via compareScoreMetrics", () => {
      const a = createMetrics({ total: 100, jmlPlus: 2 });
      const b = createMetrics({ total: 100, jmlPlus: 1 });
      expect(compareScoreMetrics(a, b, "RING_6")).toBeLessThan(0); // A unggul
    });

    it("mengurutkan atlet RING_6 sesuai hierarki: Total -> Plus -> 6 -> 5", () => {
      const participants: ParticipantScoreRecord[] = [
        {
          participantId: "p1",
          name: "Atlet A (Kalah di jml5)",
          metrics: createMetrics({ total: 100, jmlPlus: 2, jml6: 5, jml5: 1 }),
        },
        {
          participantId: "p2",
          name: "Atlet B (Menang jml5)",
          metrics: createMetrics({ total: 100, jmlPlus: 2, jml6: 5, jml5: 3 }),
        },
        {
          participantId: "p3",
          name: "Atlet C (Kalah di Plus)",
          metrics: createMetrics({ total: 100, jmlPlus: 1, jml6: 6, jml5: 3 }),
        },
        {
          participantId: "p4",
          name: "Atlet D (Skor Tertinggi)",
          metrics: createMetrics({ total: 105, jmlPlus: 0, jml6: 2, jml5: 0 }),
        },
      ];

      const sorted = sortParticipantRankings(participants, "RING_6");
      expect(sorted.map((p) => p.participantId)).toEqual(["p4", "p2", "p1", "p3"]);
    });

    it("mendeteksi grup peserta yang nilainya identik mutlak untuk shootoff", () => {
      const participants: ParticipantScoreRecord[] = [
        {
          participantId: "p1",
          metrics: createMetrics({ total: 100, jmlPlus: 2, jml6: 5, jml5: 2 }),
        },
        {
          participantId: "p2",
          metrics: createMetrics({ total: 100, jmlPlus: 2, jml6: 5, jml5: 2 }),
        },
        {
          participantId: "p3",
          metrics: createMetrics({ total: 90, jmlPlus: 0, jml6: 0, jml5: 0 }),
        },
      ];

      const tied = detectTiedGroups(participants, "RING_6");
      expect(tied).toHaveLength(1);
      expect(tied[0]?.expectedRankStart).toBe(1);
      expect(tied[0]?.expectedRankEnd).toBe(2);
      expect(tied[0]?.participants.map((p) => p.participantId)).toEqual(["p1", "p2"]);
    });
  });
});
