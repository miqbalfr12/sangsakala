import { ArrowResult, ITargetFaceStrategy, KeypadButtonDef, ScoreMetrics, TieBreakerColumnDef } from "../types";
import { createEmptyArrowResult, normalizeRawArrow } from "../base";

export class ZhambyStrategy implements ITargetFaceStrategy {
  readonly type = "ZHAMBY";
  readonly name = "Horseback Archery / Zhamby Atu (Hit/Miss)";
  readonly maxArrowValue = 1;
  readonly hasInnerBullseye = false;
  readonly defaultArrowsPerRambahan = 2;

  parseArrow(raw: string | number): ArrowResult {
    const s = normalizeRawArrow(raw);
    const res = createEmptyArrowResult();

    if (!s || s === "M" || s === "0" || s === "-") {
      res.jml0 = 1;
      res.jmlMiss = 1;
      return res;
    }

    if (s === "1" || s === "HIT" || s === "+" || s === "X") {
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
    if (b.jml1 !== a.jml1) return b.jml1 - a.jml1;
    return 0; // Seri -> Shootoff (0 atau 1)
  }

  getKeypadConfig(): KeypadButtonDef[] {
    return [
      { key: "1", label: "1 (Hit)", value: 1, color: "accent" },
      { key: "M", label: "M (Miss)", value: 0, isSpecial: true, color: "danger" },
    ];
  }

  getTieBreakerColumns(): TieBreakerColumnDef[] {
    return [
      { id: "total", label: "TOTAL HIT", tooltip: "Total Akumulasi Hit Zhamby", priority: 1 },
      { id: "jml1", label: "Hit (1)", tooltip: "Jumlah Hit", priority: 2 },
    ];
  }
}
