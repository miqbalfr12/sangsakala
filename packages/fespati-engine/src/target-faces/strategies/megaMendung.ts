import { ArrowResult, ITargetFaceStrategy, KeypadButtonDef, ScoreMetrics, TieBreakerColumnDef } from "../types";
import { createEmptyArrowResult, normalizeRawArrow } from "../base";

export class MegaMendungStrategy implements ITargetFaceStrategy {
  readonly type = "MEGA_MENDUNG";
  readonly name = "Mega Mendung Jemparingan Modern (1..10)";
  readonly maxArrowValue = 10;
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

    // Mega Mendung tidak memiliki Bullseye (+), input '+' atau 'X' diperlakukan sebagai angka 10 tanpa isPlus
    if (s === "+" || s === "X" || s === "10+") {
      res.val = 10;
      res.jml10 = 1;
      return res;
    }

    const n = parseInt(s, 10);
    if (!isNaN(n)) {
      const val = Math.max(0, Math.min(10, n));
      res.val = val;
      if (val === 10) res.jml10 = 1;
      else if (val === 9) res.jml9 = 1;
      else if (val === 8) res.jml8 = 1;
      else if (val === 7) res.jml7 = 1;
      else if (val === 6) res.jml6 = 1;
      else if (val === 5) res.jml5 = 1;
      else if (val === 4) res.jml4 = 1;
      else if (val === 3) res.jml3 = 1;
      else if (val === 2) res.jml2 = 1;
      else if (val === 1) res.jml1 = 1;
      else {
        res.jml0 = 1;
        res.jmlMiss = 1;
      }
      return res;
    }

    res.jml0 = 1;
    res.jmlMiss = 1;
    return res;
  }

  compareTieBreaker(a: ScoreMetrics, b: ScoreMetrics): number {
    if (b.total !== a.total) return b.total - a.total;
    for (const num of [10, 9, 8, 7, 6]) {
      const key = `jml${num}`;
      const diff = (b[key] ?? 0) - (a[key] ?? 0);
      if (diff !== 0) return diff;
    }
    return 0;
  }

  getKeypadConfig(): KeypadButtonDef[] {
    return [
      { key: "10", label: "10", value: 10, color: "accent" },
      { key: "9", label: "9", value: 9, color: "default" },
      { key: "8", label: "8", value: 8, color: "default" },
      { key: "7", label: "7", value: 7, color: "default" },
      { key: "6", label: "6", value: 6, color: "default" },
      { key: "5", label: "5", value: 5, color: "default" },
      { key: "4", label: "4", value: 4, color: "default" },
      { key: "3", label: "3", value: 3, color: "default" },
      { key: "2", label: "2", value: 2, color: "default" },
      { key: "1", label: "1", value: 1, color: "default" },
      { key: "M", label: "M", value: 0, isSpecial: true, color: "danger" },
    ];
  }

  getTieBreakerColumns(): TieBreakerColumnDef[] {
    return [
      { id: "total", label: "TOTAL", tooltip: "Total Akumulasi Poin", priority: 1 },
      { id: "jml10", label: "10", tooltip: "Jumlah Nilai 10", priority: 2 },
      { id: "jml9", label: "9", tooltip: "Jumlah Nilai 9", priority: 3 },
      { id: "jml8", label: "8", tooltip: "Jumlah Nilai 8", priority: 4 },
      { id: "jml7", label: "7", tooltip: "Jumlah Nilai 7", priority: 5 },
      { id: "jml6", label: "6", tooltip: "Jumlah Nilai 6", priority: 6 },
    ];
  }
}
