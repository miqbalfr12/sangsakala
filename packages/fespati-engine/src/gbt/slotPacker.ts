import { GbtPackingConfig, GbtSlot, PackedGbtResult, ParticipantGbtRecord } from "./types";

export const DEFAULT_TARGET_LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"];

/**
 * Menghitung koordinat G-BT (Gelombang, Bantalan, Target) berdasarkan indeks urutan peserta
 */
export function calculateGbtSlot(
  index: number,
  config: GbtPackingConfig = {}
): GbtSlot {
  const startGelombang = Math.max(1, config.startGelombang ?? 1);
  const startBantalan = Math.max(1, config.startBantalan ?? 1);
  const maxBantalan = Math.max(1, config.maxBantalan ?? 10);
  const targetPerBantalan = Math.max(1, config.targetPerBantalan ?? 3);

  const capacityPerGelombang = maxBantalan * targetPerBantalan;

  const gelombangOffset = Math.floor(index / capacityPerGelombang);
  const gelombang = startGelombang + gelombangOffset;

  const remainder = index % capacityPerGelombang;
  const bantalanOffset = Math.floor(remainder / targetPerBantalan);
  const bantalan = startBantalan + bantalanOffset;

  const targetIndex = remainder % targetPerBantalan;
  const target = DEFAULT_TARGET_LETTERS[targetIndex] ?? "A";

  return {
    gelombang,
    bantalan,
    target,
    label: `${gelombang}-${bantalan}${target}`,
  };
}

/**
 * Memaketkan (auto-pack) nomor G-BT untuk seluruh atlet kualifikasi dengan aturan:
 * 1. Menjaga nomor peserta manual override (isGbtKualManual === true) agar tidak tertimpa.
 * 2. Mengosongkan nomor G-BT untuk official / pendamping (isOfficial === true).
 * 3. Menghitung urutan hak slot berdasarkan antrean pembayaran.
 */
export function packCategoryGbtSlots(
  participants: ParticipantGbtRecord[],
  config: GbtPackingConfig = {},
  isOfficialCategory: boolean = false
): PackedGbtResult[] {
  // Jika kategori official, seluruh peserta dikosongkan nomor bantalan tembaknya
  if (isOfficialCategory) {
    return participants.map((p) => ({
      participantId: p.id,
      slot: null,
      isManualPreserved: false,
      isOfficialExempt: true,
    }));
  }

  // Identifikasi slot yang sudah dipesan/dikunci secara manual (occupiedSlots)
  const occupiedSlots = new Set<string>();
  for (const p of participants) {
    if (p.isGbtKualManual && p.gbtKualLabel && p.gbtKualLabel !== "-") {
      occupiedSlots.add(p.gbtKualLabel);
    }
  }

  // Urutkan peserta berdasarkan hak antrean pembayaran
  const sorted = [...participants].sort((a, b) => {
    // 1. paymentSeq asc
    const seqA = a.paymentSeq ?? 999999;
    const seqB = b.paymentSeq ?? 999999;
    if (seqA !== seqB) return seqA - seqB;

    // 2. paymentVerifiedAt asc
    const timeA = a.paymentVerifiedAt ? new Date(a.paymentVerifiedAt).getTime() : 0;
    const timeB = b.paymentVerifiedAt ? new Date(b.paymentVerifiedAt).getTime() : 0;
    if (timeA !== timeB) return timeA - timeB;

    // 3. createdAt asc
    const createA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const createB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    if (createA !== createB) return createA - createB;

    return a.id.localeCompare(b.id);
  });

  const results: PackedGbtResult[] = [];
  let currentIndex = 0;

  for (const p of sorted) {
    // Jika peserta memiliki manual override, nomornya dipertahankan murni
    if (p.isGbtKualManual && p.gelombangKual && p.bantalanKual && p.targetKual) {
      results.push({
        participantId: p.id,
        slot: {
          gelombang: p.gelombangKual,
          bantalan: p.bantalanKual,
          target: p.targetKual,
          label: p.gbtKualLabel || `${p.gelombangKual}-${p.bantalanKual}${p.targetKual}`,
        },
        isManualPreserved: true,
        isOfficialExempt: false,
      });
      continue;
    }

    // Cari slot berikutnya yang belum terpakai oleh manual override
    let slot = calculateGbtSlot(currentIndex, config);
    while (occupiedSlots.has(slot.label)) {
      currentIndex++;
      slot = calculateGbtSlot(currentIndex, config);
    }

    occupiedSlots.add(slot.label);
    currentIndex++;

    results.push({
      participantId: p.id,
      slot,
      isManualPreserved: false,
      isOfficialExempt: false,
    });
  }

  return results;
}
