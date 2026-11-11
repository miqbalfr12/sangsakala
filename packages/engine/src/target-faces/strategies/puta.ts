import { ArrowResult, ITargetFaceStrategy, KeypadButtonDef, ScoreMetrics, TieBreakerColumnDef } from "../types";
import { createEmptyArrowResult, normalizeRawArrow } from "../base";

export class PutaStrategy implements ITargetFaceStrategy {
  readonly type = "PUTA";
  readonly name = "Puta Statis Tradisional (Hit/Miss)";
  readonly maxArrowValue = 1;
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

    if (s === "1" || s === "HIT" || s === "KENA") {
      res.val = 1;
      res.jml1 = 1;
      return res;
    }

    res.jml0 = 1;
    res.jmlMiss = 1;
    return res;
  }

  compareTieBreaker(a: ScoreMetrics, b: ScoreMetrics): number {
    // Pada Puta statis, total poin sama dengan jumlah hit
    if (b.total !== a.total) return b.total - a.total;
    if (b.jml1 !== a.jml1) return b.jml1 - a.jml1;
    return 0; // Seri -> Shootoff
  }

  getKeypadConfig(): KeypadButtonDef[] {
    return [
      { key: "1", label: "1 (Hit)", value: 1, color: "accent" },
      { key: "M", label: "M (Miss)", value: 0, isSpecial: true, color: "danger" },
    ];
  }

  getTieBreakerColumns(): TieBreakerColumnDef[] {
    return [
      { id: "total", label: "TOTAL HIT", tooltip: "Total Anak Panah Kena Sasaran", priority: 1 },
      { id: "jml1", label: "Hit", tooltip: "Jumlah Hit Puta", priority: 2 },
    ];
  }
}
