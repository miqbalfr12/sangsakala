import { describe, expect, it } from "vitest";
import {
  targetFaceRegistry,
  Ring6Strategy,
  Ring5Strategy,
  MegaMendungStrategy,
  BandulanStrategy,
  RingPutaStrategy,
  PutaStrategy,
  ZhambyStrategy,
  createEmptyScoreMetrics,
} from "../src";

describe("Target Faces Module", () => {
  describe("RING_6 (FESPATI Standar)", () => {
    const strat = new Ring6Strategy();

    it("mengonversi panah reguler dan Inner Ten (+) dengan benar", () => {
      const p1 = strat.parseArrow("+");
      expect(p1.val).toBe(6);
      expect(p1.isPlus).toBe(true);
      expect(p1.jmlPlus).toBe(1);
      expect(p1.jml6).toBe(0); // Invarian: '+' TIDAK menambah jml6

      const p2 = strat.parseArrow("6");
      expect(p2.val).toBe(6);
      expect(p2.isPlus).toBe(false);
      expect(p2.jmlPlus).toBe(0);
      expect(p2.jml6).toBe(1);

      const p3 = strat.parseArrow("M");
      expect(p3.val).toBe(0);
      expect(p3.jml0).toBe(1);
      expect(p3.jmlMiss).toBe(1);
    });

    it("mematuhi hierarki tie-breaker FESPATI: Total -> (+) -> 6 -> 5", () => {
      const a = createEmptyScoreMetrics();
      const b = createEmptyScoreMetrics();

      // Total A lebih tinggi
      a.total = 100;
      b.total = 95;
      expect(strat.compareTieBreaker(a, b)).toBeLessThan(0); // A menang

      // Total sama, A unggul jumlah (+)
      b.total = 100;
      a.jmlPlus = 5;
      b.jmlPlus = 4;
      expect(strat.compareTieBreaker(a, b)).toBeLessThan(0); // A menang

      // Total & (+) sama, A unggul jumlah 6
      b.jmlPlus = 5;
      a.jml6 = 8;
      b.jml6 = 7;
      expect(strat.compareTieBreaker(a, b)).toBeLessThan(0); // A menang

      // Total, (+), & 6 sama, A unggul jumlah 5
      b.jml6 = 8;
      a.jml5 = 10;
      b.jml5 = 9;
      expect(strat.compareTieBreaker(a, b)).toBeLessThan(0); // A menang

      // Seluruh kriteria sama -> Seri (0)
      b.jml5 = 10;
      expect(strat.compareTieBreaker(a, b)).toBe(0);
    });
  });

  describe("RING_5 (Tradisional Ring 5)", () => {
    const strat = new Ring5Strategy();

    it("Inner Ten (+) bernilai 5 poin dan memecah seri dengan jml5", () => {
      const pPlus = strat.parseArrow("+");
      expect(pPlus.val).toBe(5);
      expect(pPlus.isPlus).toBe(true);
      expect(pPlus.jmlPlus).toBe(1);
      expect(pPlus.jml5).toBe(0);

      const a = createEmptyScoreMetrics();
      const b = createEmptyScoreMetrics();
      a.total = 150;
      b.total = 150;
      a.jmlPlus = 2;
      b.jmlPlus = 1;
      expect(strat.compareTieBreaker(a, b)).toBeLessThan(0);
    });
  });

  describe("MEGA_MENDUNG (Jemparingan Modern 1..10)", () => {
    const strat = new MegaMendungStrategy();

    it("mengonversi panah 1..10, input '+' dikonversi menjadi 10 tanpa isPlus", () => {
      const pPlus = strat.parseArrow("+");
      expect(pPlus.val).toBe(10);
      expect(pPlus.isPlus).toBe(false);
      expect(pPlus.jml10).toBe(1);
      expect(pPlus.jmlPlus).toBe(0);

      const a = createEmptyScoreMetrics();
      const b = createEmptyScoreMetrics();
      a.total = 200;
      b.total = 200;
      a.jml10 = 5;
      b.jml10 = 4;
      expect(strat.compareTieBreaker(a, b)).toBeLessThan(0);
    });
  });

  describe("BANDULAN (Jemparingan Bandulan Tradisional)", () => {
    const strat = new BandulanStrategy();

    it("hanya memiliki nilai 2 (Kepala Merah), 1 (Badan Putih), dan Meleset", () => {
      const p2 = strat.parseArrow("2");
      expect(p2.val).toBe(2);
      expect(p2.jml2).toBe(1);

      const p1 = strat.parseArrow("1");
      expect(p1.val).toBe(1);
      expect(p1.jml1).toBe(1);

      const a = createEmptyScoreMetrics();
      const b = createEmptyScoreMetrics();
      a.total = 10;
      b.total = 10;
      a.jml2 = 3; // Lebih banyak Kepala Merah
      b.jml2 = 2;
      expect(strat.compareTieBreaker(a, b)).toBeLessThan(0);
    });
  });

  describe("RING_PUTA (Tradisional Ring Puta)", () => {
    const strat = new RingPutaStrategy();

    it("mencatat nilai 2 (Dalam), 1 (Luar), dan 0 (Meleset)", () => {
      const p2 = strat.parseArrow("2");
      expect(p2.val).toBe(2);
      expect(p2.jml2).toBe(1);

      const p1 = strat.parseArrow("1");
      expect(p1.val).toBe(1);
      expect(p1.jml1).toBe(1);

      const miss = strat.parseArrow("0");
      expect(miss.val).toBe(0);
      expect(miss.jml0).toBe(1);
    });
  });

  describe("PUTA (Puta Statis)", () => {
    const strat = new PutaStrategy();

    it("mencatat nilai 1 (Hit) dan 0 (Miss)", () => {
      const hit = strat.parseArrow("1");
      expect(hit.val).toBe(1);
      expect(hit.jml1).toBe(1);

      const miss = strat.parseArrow("M");
      expect(miss.val).toBe(0);
      expect(miss.jml0).toBe(1);
    });
  });

  describe("ZHAMBY (Horseback Archery / Zhamby Atu)", () => {
    const strat = new ZhambyStrategy();

    it("mencatat Hit (1) dan Miss (0)", () => {
      const hit = strat.parseArrow("1");
      expect(hit.val).toBe(1);
      expect(hit.jml1).toBe(1);

      const miss = strat.parseArrow("M");
      expect(miss.val).toBe(0);
      expect(miss.jml0).toBe(1);
      expect(miss.jmlMiss).toBe(1);
    });
  });

  describe("Dynamic Target Face Registry", () => {
    it("dapat mendaftarkan custom target face via JSON konfigurasi", () => {
      targetFaceRegistry.registerCustom({
        type: "CUSTOM_8",
        name: "Sasaran 8 Ring Kustom",
        maxArrowValue: 8,
        hasInnerBullseye: true,
        bullseyeValue: 8,
        defaultArrowsPerRambahan: 5,
        tieBreakerHierarchy: ["total", "jmlPlus", "jml8", "jml7"],
      });

      const strat = targetFaceRegistry.get("CUSTOM_8");
      expect(strat.type).toBe("CUSTOM_8");
      expect(strat.maxArrowValue).toBe(8);

      const arrowPlus = strat.parseArrow("+");
      expect(arrowPlus.val).toBe(8);
      expect(arrowPlus.isPlus).toBe(true);

      const arrow8 = strat.parseArrow("8");
      expect(arrow8.val).toBe(8);
      expect(arrow8.jml8).toBe(1);
    });

    it("fallback ke RING_6 jika tipe tidak dikenal", () => {
      const strat = targetFaceRegistry.get("UNKNOWN_XYZ");
      expect(strat.type).toBe("RING_6");
    });
  });
});
