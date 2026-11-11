import { ArrowValidationResult } from "./types";

/**
 * Validasi kelengkapan anak panah secara dinamis berdasarkan konfigurasi kategori
 * Sesuai instruksi Kang Iqbal: "validasi total panah jangan hardcode 36 karna bisa beda-beda".
 *
 * Rumus: Expected = maxRambahan * arrowsPerRambahan
 */
export function validateTotalArrows(
  recordedCount: number,
  maxRambahan: number = 6,
  arrowsPerRambahan: number = 6
): ArrowValidationResult {
  const safeRambahan = Math.max(1, maxRambahan);
  const safeArrowsPerRambahan = Math.max(1, arrowsPerRambahan);
  const expectedTotalArrows = safeRambahan * safeArrowsPerRambahan;

  const missingArrowsCount = Math.max(0, expectedTotalArrows - recordedCount);
  const excessArrowsCount = Math.max(0, recordedCount - expectedTotalArrows);
  const isValid = recordedCount === expectedTotalArrows;

  let message = "Jumlah anak panah lengkap dan valid.";
  if (missingArrowsCount > 0) {
    message = `Kurang ${missingArrowsCount} anak panah. Diharapkan ${expectedTotalArrows} panah (${safeRambahan} rambahan x ${safeArrowsPerRambahan} panah), tercatat ${recordedCount} panah.`;
  } else if (excessArrowsCount > 0) {
    message = `Kelebihan ${excessArrowsCount} anak panah. Diharapkan ${expectedTotalArrows} panah, tercatat ${recordedCount} panah.`;
  }

  return {
    expectedTotalArrows,
    recordedArrowsCount: recordedCount,
    missingArrowsCount,
    excessArrowsCount,
    isValid,
    message,
  };
}
