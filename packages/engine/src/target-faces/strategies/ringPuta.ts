import { ArrowResult, ITargetFaceStrategy, KeypadButtonDef, ScoreMetrics, TieBreakerColumnDef } from "../types";
import { createEmptyArrowResult, normalizeRawArrow } from "../base";

export class RingPutaStrategy implements ITargetFaceStrategy {
  readonly type = "RING_PUTA";
  readonly name = "Ring Puta Tradisional (1..2)";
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

    if (s === "2" || s === "DALAM" || s === "RING_DALAM") {
      res.val = 2;
      res.jml2 = 1;
      return res;
    }

    if (s === "1" || s === "LUAR" || s === "RING_LUAR") {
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
    if (b.jml2 !== a.jml2) return b.jml2 - a.jml2;
    if (b.jml1 !== a.jml1) return b.jml1 - a.jml1;
    return 0;
  }

  getKeypadConfig(): KeypadButtonDef[] {
    return [
      { key: "2", label: "2 (Ring Dalam)", value: 2, color: "accent" },
      { key: "1", label: "1 (Ring Luar)", value: 1, color: "default" },
      { key: "M", label: "M (Miss)", value: 0, isSpecial: true, color: "danger" },
    ];
  }

  getTieBreakerColumns(): TieBreakerColumnDef[] {
    return [
      { id: "total", label: "TOTAL", tooltip: "Total Akumulasi Poin", priority: 1 },
      { id: "jml2", label: "Ring 2", tooltip: "Jumlah Ring Dalam (2 Poin)", priority: 2 },
      { id: "jml1", label: "Ring 1", tooltip: "Jumlah Ring Luar (1 Poin)", priority: 3 },
    ];
  }
}
