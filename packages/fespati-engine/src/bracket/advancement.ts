import { BracketAdvancementRoute, PodiumPlaces, SupportedBaganSize } from "./types";

/**
 * Menghitung rute kenaikan pemenang dan atlet kalah (bracket feeder geometry)
 * berdasarkan ukuran bagan (2, 4, 8, 16, 32, 64) dan nomor pertandingan yang selesai.
 */
export function getBracketAdvancementRoute(
  baganSize: SupportedBaganSize,
  matchNumber: number
): BracketAdvancementRoute {
  // Kasus Bagan 2 (Hanya Final Langsung)
  if (baganSize === 2) {
    return {};
  }

  // Kasus Bagan 4 (M1, M2: Semifinal -> M4: Final Emas, M3: Juara 3)
  if (baganSize === 4) {
    if (matchNumber === 1) {
      return {
        winnerTarget: { matchNumber: 4, slot: "A" },
        loserTarget: { matchNumber: 3, slot: "A" },
      };
    }
    if (matchNumber === 2) {
      return {
        winnerTarget: { matchNumber: 4, slot: "B" },
        loserTarget: { matchNumber: 3, slot: "B" },
      };
    }
    return {};
  }

  // Kasus Bagan 8 (M1..M4: Quarter, M5..M6: Semi, M7: Juara 3, M8: Final)
  if (baganSize === 8) {
    if (matchNumber >= 1 && matchNumber <= 4) {
      const targetMatch = 4 + Math.ceil(matchNumber / 2); // M5..M6
      const slot = matchNumber % 2 === 1 ? "A" : "B";
      return { winnerTarget: { matchNumber: targetMatch, slot } };
    }
    if (matchNumber === 5) {
      return {
        winnerTarget: { matchNumber: 8, slot: "A" },
        loserTarget: { matchNumber: 7, slot: "A" },
      };
    }
    if (matchNumber === 6) {
      return {
        winnerTarget: { matchNumber: 8, slot: "B" },
        loserTarget: { matchNumber: 7, slot: "B" },
      };
    }
    return {};
  }

  // Kasus Bagan 16 (M1..M8: 1/8, M9..M12: Quarter, M13..M14: Semi, M15: Juara 3, M16: Final)
  if (baganSize === 16) {
    if (matchNumber >= 1 && matchNumber <= 8) {
      const targetMatch = 8 + Math.ceil(matchNumber / 2); // M9..M12
      const slot = matchNumber % 2 === 1 ? "A" : "B";
      return { winnerTarget: { matchNumber: targetMatch, slot } };
    }
    if (matchNumber >= 9 && matchNumber <= 12) {
      const offset = matchNumber - 8; // 1..4
      const targetMatch = 12 + Math.ceil(offset / 2); // M13..M14
      const slot = offset % 2 === 1 ? "A" : "B";
      return { winnerTarget: { matchNumber: targetMatch, slot } };
    }
    if (matchNumber === 13) {
      return {
        winnerTarget: { matchNumber: 16, slot: "A" },
        loserTarget: { matchNumber: 15, slot: "A" },
      };
    }
    if (matchNumber === 14) {
      return {
        winnerTarget: { matchNumber: 16, slot: "B" },
        loserTarget: { matchNumber: 15, slot: "B" },
      };
    }
    return {};
  }

  // Kasus Bagan 32 (M1..M16: 1/16, M17..M24: 1/8, M25..M28: Quarter, M29..M30: Semi, M31: Juara 3, M32: Final)
  if (baganSize === 32) {
    if (matchNumber >= 1 && matchNumber <= 16) {
      const targetMatch = 16 + Math.ceil(matchNumber / 2); // M17..M24
      const slot = matchNumber % 2 === 1 ? "A" : "B";
      return { winnerTarget: { matchNumber: targetMatch, slot } };
    }
    if (matchNumber >= 17 && matchNumber <= 24) {
      const offset = matchNumber - 16; // 1..8
      const targetMatch = 24 + Math.ceil(offset / 2); // M25..M28
      const slot = offset % 2 === 1 ? "A" : "B";
      return { winnerTarget: { matchNumber: targetMatch, slot } };
    }
    if (matchNumber >= 25 && matchNumber <= 28) {
      const offset = matchNumber - 24; // 1..4
      const targetMatch = 28 + Math.ceil(offset / 2); // M29..M30
      const slot = offset % 2 === 1 ? "A" : "B";
      return { winnerTarget: { matchNumber: targetMatch, slot } };
    }
    if (matchNumber === 29) {
      return {
        winnerTarget: { matchNumber: 32, slot: "A" },
        loserTarget: { matchNumber: 31, slot: "A" },
      };
    }
    if (matchNumber === 30) {
      return {
        winnerTarget: { matchNumber: 32, slot: "B" },
        loserTarget: { matchNumber: 31, slot: "B" },
      };
    }
    return {};
  }

  // Kasus Bagan 64 (M1..M32: 1/32, M33..M48: 1/16, M49..M56: 1/8, M57..M60: Quarter, M61..M62: Semi, M63: Juara 3, M64: Final)
  if (baganSize === 64) {
    if (matchNumber >= 1 && matchNumber <= 32) {
      const targetMatch = 32 + Math.ceil(matchNumber / 2);
      const slot = matchNumber % 2 === 1 ? "A" : "B";
      return { winnerTarget: { matchNumber: targetMatch, slot } };
    }
    if (matchNumber >= 33 && matchNumber <= 48) {
      const offset = matchNumber - 32;
      const targetMatch = 48 + Math.ceil(offset / 2);
      const slot = offset % 2 === 1 ? "A" : "B";
      return { winnerTarget: { matchNumber: targetMatch, slot } };
    }
    if (matchNumber >= 49 && matchNumber <= 56) {
      const offset = matchNumber - 48;
      const targetMatch = 56 + Math.ceil(offset / 2);
      const slot = offset % 2 === 1 ? "A" : "B";
      return { winnerTarget: { matchNumber: targetMatch, slot } };
    }
    if (matchNumber >= 57 && matchNumber <= 60) {
      const offset = matchNumber - 56;
      const targetMatch = 60 + Math.ceil(offset / 2);
      const slot = offset % 2 === 1 ? "A" : "B";
      return { winnerTarget: { matchNumber: targetMatch, slot } };
    }
    if (matchNumber === 61) {
      return {
        winnerTarget: { matchNumber: 64, slot: "A" },
        loserTarget: { matchNumber: 63, slot: "A" },
      };
    }
    if (matchNumber === 62) {
      return {
        winnerTarget: { matchNumber: 64, slot: "B" },
        loserTarget: { matchNumber: 63, slot: "B" },
      };
    }
    return {};
  }

  return {};
}

/**
 * Menghasilkan penamaan gelar podium juara resmi FESPATI
 */
export function getPodiumTitles(podium: PodiumPlaces): Record<string, string> {
  const result: Record<string, string> = {
    [podium.goldWinnerId]: "Juara 1 (Emas)",
    [podium.silverWinnerId]: "Juara 2 (Perak)",
  };

  if (podium.bronzeWinnerId) {
    result[podium.bronzeWinnerId] = "Juara 3 (Perunggu)";
  }
  if (podium.fourthPlaceId) {
    result[podium.fourthPlaceId] = "Peringkat 4";
  }

  return result;
}
