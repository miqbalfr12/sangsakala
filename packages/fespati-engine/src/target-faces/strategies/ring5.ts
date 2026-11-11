import { ArrowResult, ITargetFaceStrategy, KeypadButtonDef, ScoreMetrics, TieBreakerColumnDef } from "../types";
import { createEmptyArrowResult, normalizeRawArrow } from "../base";

export class Ring5Strategy implements ITargetFaceStrategy {
  readonly type = "RING_5";
  readonly name = "Tradisional Ring 5";
  readonly maxArrowValue = 5;
  readonly hasInnerBullseye = true;
  readonly defaultArrowsPerRambahan = 6;

  parseArrow(raw: string | number): ArrowResult {
    const s = normalizeRawArrow(raw);
    const res = createEmptyArrowResult();

    if (!s || s === "M" || s === "0" || s === "-") {
      res.jml0 = 1;
      res.jmlMiss = 1;
      return res;
    }

    if (s === "+" || s === "X") {
      res.val = 5;
      res.isPlus = true;
      res.jmlPlus = 1;
      return res;
    }

    const n = parseInt(s, 10);
    if (!isNaN(n)) {
      const val = Math.max(0, Math.min(5, n));
      res.val = val;
      if (val === 5) res.jml5 = 1;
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
    if (b.jmlPlus !== a.jmlPlus) return b.jmlPlus - a.jmlPlus;
    if (b.jml5 !== a.jml5) return b.jml5 - a.jml5;
    if (b.jml4 !== a.jml4) return b.jml4 - a.jml4;
    return 0;
  }

  getKeypadConfig(): KeypadButtonDef[] {
    return [
      { key: "+", label: "+", value: 5, isSpecial: true, color: "accent" },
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
      { id: "jmlPlus", label: "+", tooltip: "Inner Bullseye (+ bernilai 5)", priority: 2 },
      { id: "jml5", label: "5", tooltip: "Jumlah Nilai 5", priority: 3 },
      { id: "jml4", label: "4", tooltip: "Jumlah Nilai 4", priority: 4 },
    ];
  }
}
