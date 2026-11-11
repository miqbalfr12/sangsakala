import { describe, expect, it } from "vitest";
import { calculateGbtSlot, packCategoryGbtSlots } from "../src/gbt";
import { ParticipantGbtRecord } from "../src/gbt/types";

describe("GBT (Gelombang-Bantalan-Target) Module", () => {
  describe("calculateGbtSlot", () => {
    it("menghitung koordinat G-BT standar (10 bantalan x 3 target/bantalan)", () => {
      // Index 0: Bantalan 1 Target A Gelombang 1
      expect(calculateGbtSlot(0)).toEqual({
        gelombang: 1,
        bantalan: 1,
        target: "A",
        label: "1-1A",
      });

      // Index 1: 1-1B
      expect(calculateGbtSlot(1)).toEqual({
        gelombang: 1,
        bantalan: 1,
        target: "B",
        label: "1-1B",
      });

      // Index 2: 1-1C
      expect(calculateGbtSlot(2)).toEqual({
        gelombang: 1,
        bantalan: 1,
        target: "C",
        label: "1-1C",
      });

      // Index 3: 1-2A
      expect(calculateGbtSlot(3)).toEqual({
        gelombang: 1,
        bantalan: 2,
        target: "A",
        label: "1-2A",
      });

      // Index 29: 1-10C (kapasitas gelombang 1 penuh)
      expect(calculateGbtSlot(29)).toEqual({
        gelombang: 1,
        bantalan: 10,
        target: "C",
        label: "1-10C",
      });

      // Index 30: Berpindah ke Gelombang 2 Bantalan 1 Target A
      expect(calculateGbtSlot(30)).toEqual({
        gelombang: 2,
        bantalan: 1,
        target: "A",
        label: "2-1A",
      });
    });

    it("mendukung konfigurasi custom bantalan dan target per bantalan", () => {
      // 5 bantalan, 2 target per bantalan (A & B) -> kapasitas 10 slot per gelombang
      const config = { maxBantalan: 5, targetPerBantalan: 2 };

      expect(calculateGbtSlot(0, config).label).toBe("1-1A");
      expect(calculateGbtSlot(1, config).label).toBe("1-1B");
      expect(calculateGbtSlot(2, config).label).toBe("1-2A");
      expect(calculateGbtSlot(9, config).label).toBe("1-5B");
      expect(calculateGbtSlot(10, config).label).toBe("2-1A");
    });
  });

  describe("packCategoryGbtSlots", () => {
    it("mengosongkan slot G-BT jika kategori adalah official / pendamping", () => {
      const participants: ParticipantGbtRecord[] = [
        { id: "off-1", name: "Official 1" },
        { id: "off-2", name: "Official 2" },
      ];

      const results = packCategoryGbtSlots(participants, {}, true);

      expect(results).toHaveLength(2);
      expect(results[0]?.slot).toBeNull();
      expect(results[0]?.isOfficialExempt).toBe(true);
      expect(results[1]?.slot).toBeNull();
      expect(results[1]?.isOfficialExempt).toBe(true);
    });

    it("mempertahankan nomor manual override (isGbtKualManual: true) dan melompati slot occupied", () => {
      const participants: ParticipantGbtRecord[] = [
        // Peserta 1: Otomatis (paymentSeq 1)
        { id: "p1", name: "Atlet Satu", paymentSeq: 1 },
        // Peserta 2: Manual lock ke slot 1-1B (isGbtKualManual: true)
        {
          id: "p2",
          name: "Atlet Dua (Manual 1-1B)",
          paymentSeq: 2,
          isGbtKualManual: true,
          gelombangKual: 1,
          bantalanKual: 1,
          targetKual: "B",
          gbtKualLabel: "1-1B",
        },
        // Peserta 3: Otomatis (paymentSeq 3) -> harusnya dapat 1-1C karena 1-1B sudah terisi manual
        { id: "p3", name: "Atlet Tiga", paymentSeq: 3 },
      ];

      const results = packCategoryGbtSlots(participants);

      // Cari hasil per peserta
      const r1 = results.find((r) => r.participantId === "p1");
      const r2 = results.find((r) => r.participantId === "p2");
      const r3 = results.find((r) => r.participantId === "p3");

      expect(r1?.slot?.label).toBe("1-1A");
      expect(r1?.isManualPreserved).toBe(false);

      expect(r2?.slot?.label).toBe("1-1B");
      expect(r2?.isManualPreserved).toBe(true);

      // p3 melompati 1-1B yang sudah occupied dan mendapatkan 1-1C
      expect(r3?.slot?.label).toBe("1-1C");
      expect(r3?.isManualPreserved).toBe(false);
    });
  });
});
