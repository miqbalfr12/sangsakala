import { describe, expect, it } from "vitest";
import {
  getCategoryBadgeLabel,
  sortCategoriesCanonically,
  validateTotalArrows,
} from "../src/categories";

describe("Categories & Arrow Validation Module", () => {
  describe("sortCategoriesCanonically", () => {
    it("mengurutkan kategori secara kanonikal: Pelajar U-9 -> U-12 -> U-15 -> U-18 -> Dewasa -> Jemparingan", () => {
      const categories = [
        { name: "Dewasa Putra", slug: "dewasa-pa" },
        { name: "Pelajar U-12 Putra", slug: "u-12-pa" },
        { name: "Jemparingan Putra", slug: "jemparingan-pa" },
        { name: "Pelajar U-9 Putri", slug: "u-9-pi" },
        { name: "Pelajar U-9 Putra", slug: "u-9-pa" },
        { name: "Official Kontingen", slug: "official" },
      ];

      const sorted = sortCategoriesCanonically(categories);
      const sortedSlugs = sorted.map((c) => c.slug);

      expect(sortedSlugs).toEqual([
        "u-9-pa",
        "u-9-pi",
        "u-12-pa",
        "dewasa-pa",
        "jemparingan-pa",
        "official",
      ]);
    });
  });

  describe("getCategoryBadgeLabel", () => {
    it("menampilkan nama biasa untuk kategori reguler", () => {
      const label = getCategoryBadgeLabel({
        id: "cat-1",
        name: "Dewasa Putra",
        slug: "dewasa-pa",
      });
      expect(label).toBe("Dewasa Putra");
    });

    it("menambahkan tag [EKSIBISI] jika kategori berstatus eksibisi", () => {
      const label = getCategoryBadgeLabel({
        id: "cat-2",
        name: "Horsebow Barebow Pelajar",
        slug: "hb-pelajar",
        isExhibition: true,
      });
      expect(label).toBe("Horsebow Barebow Pelajar [EKSIBISI]");
    });
  });

  describe("validateTotalArrows (Dynamic Arrow Count)", () => {
    it("memvalidasi jumlah panah standar FESPATI (6 rambahan x 6 panah = 36)", () => {
      const valid = validateTotalArrows(36, 6, 6);
      expect(valid.isValid).toBe(true);
      expect(valid.expectedTotalArrows).toBe(36);
      expect(valid.missingArrowsCount).toBe(0);
      expect(valid.excessArrowsCount).toBe(0);

      const kurang = validateTotalArrows(30, 6, 6);
      expect(kurang.isValid).toBe(false);
      expect(kurang.missingArrowsCount).toBe(6);
      expect(kurang.message).toContain("Kurang 6 anak panah");

      const lebih = validateTotalArrows(38, 6, 6);
      expect(lebih.isValid).toBe(false);
      expect(lebih.excessArrowsCount).toBe(2);
      expect(lebih.message).toContain("Kelebihan 2 anak panah");
    });

    it("memvalidasi jumlah panah non-standar / dinamis (contoh: Jemparingan 4 rambahan x 4 panah = 16)", () => {
      // 4 rambahan x 4 panah = 16 anak panah
      const validJemparingan = validateTotalArrows(16, 4, 4);
      expect(validJemparingan.isValid).toBe(true);
      expect(validJemparingan.expectedTotalArrows).toBe(16);

      const kurangJemparingan = validateTotalArrows(12, 4, 4);
      expect(kurangJemparingan.isValid).toBe(false);
      expect(kurangJemparingan.missingArrowsCount).toBe(4);
    });

    it("memvalidasi format 3 rambahan x 6 panah = 18 anak panah", () => {
      const res = validateTotalArrows(18, 3, 6);
      expect(res.isValid).toBe(true);
      expect(res.expectedTotalArrows).toBe(18);
    });
  });
});
