import { SeedingPairing, SupportedBaganSize } from "./types";

/**
 * Menghasilkan urutan benih (seeding array) menggunakan rumus rekursif standar turnamen panahan internasional.
 * Menjamin Seed 1 dan Seed 2 berada di pool terpisah (hanya bisa bertemu di Final),
 * serta Seed 1..4 hanya bisa bertemu di babak Semifinal.
 */
export function generateSeedSequence(size: SupportedBaganSize): number[] {
  let seeds = [1, 2];

  while (seeds.length < size) {
    const nextSize = seeds.length * 2;
    const nextSeeds: number[] = [];
    const sum = nextSize + 1;

    for (const seed of seeds) {
      nextSeeds.push(seed);
      nextSeeds.push(sum - seed);
    }
    seeds = nextSeeds;
  }

  return seeds;
}

/**
 * Menghasilkan daftar pasangan aduan (pairings) babak pertama untuk ukuran bagan 2, 4, 8, 16, 32, dan 64
 */
export function generateSeedingPairings(size: SupportedBaganSize): SeedingPairing[] {
  if (size === 2) {
    return [{ matchNumber: 1, seedA: 1, seedB: 2 }];
  }

  const sequence = generateSeedSequence(size);
  const pairings: SeedingPairing[] = [];

  for (let i = 0; i < sequence.length; i += 2) {
    const sA = sequence[i]!;
    const sB = sequence[i + 1]!;
    pairings.push({
      matchNumber: pairings.length + 1,
      seedA: sA,
      seedB: sB,
    });
  }

  return pairings;
}
