import { ArrowResult, ITargetFaceStrategy, KeypadButtonDef, ScoreMetrics, TieBreakerColumnDef } from "../types";
import { createEmptyArrowResult, normalizeRawArrow } from "../base";

export class BandulanStrategy implements ITargetFaceStrategy {
  readonly type = "BANDULAN";
  readonly name = "Jemparingan Bandulan Tradisional (Molo)";
  readonly maxArrowValue = 2;
  readonly hasInnerBullseye = false;
  readonly defaultArrowsPerRambahan = 4;

  parseArrow(raw: string | number): ArrowResult {
    const s = normalizeRawArrow(raw);
    const res = createEmptyArrowResult();

    if (!s || s === "M" || s === "0" || s === "-") {
      res.jml0 = 1;
      res.jmlMiss = 1;
      return res;
    }

    if (s === "2" || s === "MERAH" || s === "KEPALA") {
      res.val = 2;
      res.jml2 = 1;
      return res;
    }

    if (s === "1" || s === "PUTIH" || s === "BADAN") {
      res.val = 1;
      res.jml1 = 1;
      return res;
    }

    res.jml0 = 1;
    res.jmlMiss = 1;
    return res;
  }

  compareTieBreaker(a: ScoreMetrics, b: ScoreMetrics): number {
    if (b.total !== a.total) return b.total - a.total;
    if (b.jml2 !== a.jml2) return b.jml2 - a.jml2; // Jumlah Merah (Kepala) lebih banyak menang
    if (b.jml1 !== a.jml1) return b.jml1 - a.jml1; // Jumlah Putih (Badan) lebih banyak menang
    return 0;
  }

  getKeypadConfig(): KeypadButtonDef[] {
    return [
      { key: "2", label: "2 (Merah)", value: 2, color: "danger" },
      { key: "1", label: "1 (Putih)", value: 1, color: "default" },
      { key: "M", label: "M (Meleset)", value: 0, isSpecial: true, color: "warning" },
    ];
  }

  getTieBreakerColumns(): TieBreakerColumnDef[] {
    return [
      { id: "total", label: "TOTAL", tooltip: "Total Akumulasi Poin Bandulan", priority: 1 },
      { id: "jml2", label: "Merah (2)", tooltip: "Jumlah Kepala Merah (2 Poin)", priority: 2 },
      { id: "jml1", label: "Putih (1)", tooltip: "Jumlah Badan Putih (1 Poin)", priority: 3 },
    ];
  }
}
