import { describe, expect, it } from "vitest";
import {
  evaluateByeMatch,
  generateSeedingPairings,
  generateSeedSequence,
  getBracketAdvancementRoute,
  getPodiumTitles,
} from "../src/bracket";

describe("Bracket & Universal Seeding Module", () => {
  describe("generateSeedSequence & generateSeedingPairings", () => {
    it("menghasilkan pairing bagan 2 dengan benar", () => {
      const pairings = generateSeedingPairings(2);
      expect(pairings).toHaveLength(1);
      expect(pairings[0]).toEqual({ matchNumber: 1, seedA: 1, seedB: 2 });
    });

    it("menghasilkan pairing bagan 4 dengan benar", () => {
      const pairings = generateSeedingPairings(4);
      expect(pairings).toHaveLength(2);
      expect(pairings[0]).toEqual({ matchNumber: 1, seedA: 1, seedB: 4 });
      expect(pairings[1]).toEqual({ matchNumber: 2, seedA: 2, seedB: 3 });
    });

    it("menghasilkan pairing bagan 8 dengan benar", () => {
      const pairings = generateSeedingPairings(8);
      expect(pairings).toHaveLength(4);
      expect(pairings[0]).toEqual({ matchNumber: 1, seedA: 1, seedB: 8 });
      expect(pairings[1]).toEqual({ matchNumber: 2, seedA: 4, seedB: 5 });
      expect(pairings[2]).toEqual({ matchNumber: 3, seedA: 2, seedB: 7 });
      expect(pairings[3]).toEqual({ matchNumber: 4, seedA: 3, seedB: 6 });
    });

    it("menghasilkan 8 pairing bagan 16 identik dengan standar bagan IHC", () => {
      const pairings = generateSeedingPairings(16);
      expect(pairings).toHaveLength(8);

      // Match 1: 1 vs 16
      expect(pairings[0]).toEqual({ matchNumber: 1, seedA: 1, seedB: 16 });
      // Match 2: 8 vs 9
      expect(pairings[1]).toEqual({ matchNumber: 2, seedA: 8, seedB: 9 });
      // Match 3: 4 vs 13
      expect(pairings[2]).toEqual({ matchNumber: 3, seedA: 4, seedB: 13 });
      // Match 4: 5 vs 12
      expect(pairings[3]).toEqual({ matchNumber: 4, seedA: 5, seedB: 12 });
      // Match 5: 2 vs 15
      expect(pairings[4]).toEqual({ matchNumber: 5, seedA: 2, seedB: 15 });
      // Match 6: 7 vs 10
      expect(pairings[5]).toEqual({ matchNumber: 6, seedA: 7, seedB: 10 });
      // Match 7: 3 vs 14
      expect(pairings[6]).toEqual({ matchNumber: 7, seedA: 3, seedB: 14 });
      // Match 8: 6 vs 11
      expect(pairings[7]).toEqual({ matchNumber: 8, seedA: 6, seedB: 11 });
    });

    it("menghasilkan 16 pairing bagan 32 dan menjamin Seed 1 dan 2 berada di pool terpisah", () => {
      const sequence = generateSeedSequence(32);
      expect(sequence).toHaveLength(32);

      const pairings = generateSeedingPairings(32);
      expect(pairings).toHaveLength(16);

      // Top bracket pool (Match 1..8)
      const topSeeds = pairings.slice(0, 8).flatMap((p) => [p.seedA, p.seedB]);
      // Bottom bracket pool (Match 9..16)
      const bottomSeeds = pairings.slice(8, 16).flatMap((p) => [p.seedA, p.seedB]);

      // Seed 1 wajib di top half, Seed 2 wajib di bottom half
      expect(topSeeds).toContain(1);
      expect(topSeeds).not.toContain(2);
      expect(bottomSeeds).toContain(2);
      expect(bottomSeeds).not.toContain(1);
    });

    it("menghasilkan 32 pairing bagan 64 tanpa error", () => {
      const pairings = generateSeedingPairings(64);
      expect(pairings).toHaveLength(32);
      expect(pairings[0]).toEqual({ matchNumber: 1, seedA: 1, seedB: 64 });
    });
  });

  describe("getBracketAdvancementRoute & Feeder Semifinal Loser", () => {
    it("menghitung rute kenaikan pemenang bagan 16 ronde 1 ke perempat final", () => {
      const route1 = getBracketAdvancementRoute(16, 1);
      expect(route1.winnerTarget).toEqual({ matchNumber: 9, slot: "A" });

      const route2 = getBracketAdvancementRoute(16, 2);
      expect(route2.winnerTarget).toEqual({ matchNumber: 9, slot: "B" });
    });

    it("merutekan atlet kalah di Semifinal ke Perebutan Juara 3 (Bronze Match)", () => {
      // Pada bagan 16: M13 & M14 adalah semifinal
      // Pemenang M13 ke Final (M16 Slot A), Pecundang M13 ke Juara 3 (M15 Slot A)
      const routeSemi1 = getBracketAdvancementRoute(16, 13);
      expect(routeSemi1.winnerTarget).toEqual({ matchNumber: 16, slot: "A" });
      expect(routeSemi1.loserTarget).toEqual({ matchNumber: 15, slot: "A" });

      // Pemenang M14 ke Final (M16 Slot B), Pecundang M14 ke Juara 3 (M15 Slot B)
      const routeSemi2 = getBracketAdvancementRoute(16, 14);
      expect(routeSemi2.winnerTarget).toEqual({ matchNumber: 16, slot: "B" });
      expect(routeSemi2.loserTarget).toEqual({ matchNumber: 15, slot: "B" });
    });

    it("merutekan semifinal pada bagan 32 dengan tepat ke Bronze Match dan Final", () => {
      // Bagan 32: M29 & M30 semifinal, M31 juara 3, M32 final
      const routeSemi1 = getBracketAdvancementRoute(32, 29);
      expect(routeSemi1.winnerTarget).toEqual({ matchNumber: 32, slot: "A" });
      expect(routeSemi1.loserTarget).toEqual({ matchNumber: 31, slot: "A" });

      const routeSemi2 = getBracketAdvancementRoute(32, 30);
      expect(routeSemi2.winnerTarget).toEqual({ matchNumber: 32, slot: "B" });
      expect(routeSemi2.loserTarget).toEqual({ matchNumber: 31, slot: "B" });
    });
  });

  describe("evaluateByeMatch & Podium Titles", () => {
    it("mendeteksi kemenangan BYE jika lawan tidak hadir / slot kosong", () => {
      const byeA = evaluateByeMatch("atlet-1", null);
      expect(byeA.isBye).toBe(true);
      expect(byeA.winnerParticipantId).toBe("atlet-1");
      expect(byeA.hasOpponent).toBe(false);

      const byeB = evaluateByeMatch(null, "atlet-2");
      expect(byeB.isBye).toBe(true);
      expect(byeB.winnerParticipantId).toBe("atlet-2");
      expect(byeB.hasOpponent).toBe(false);
    });

    it("mengembalikan status normal jika kedua atlet terisi", () => {
      const match = evaluateByeMatch("atlet-1", "atlet-2");
      expect(match.isBye).toBe(false);
      expect(match.hasOpponent).toBe(true);
    });

    it("menghasilkan label podium resmi FESPATI", () => {
      const titles = getPodiumTitles({
        goldWinnerId: "p1",
        silverWinnerId: "p2",
        bronzeWinnerId: "p3",
        fourthPlaceId: "p4",
      });

      expect(titles["p1"]).toBe("Juara 1 (Emas)");
      expect(titles["p2"]).toBe("Juara 2 (Perak)");
      expect(titles["p3"]).toBe("Juara 3 (Perunggu)");
      expect(titles["p4"]).toBe("Peringkat 4");
    });
  });
});
