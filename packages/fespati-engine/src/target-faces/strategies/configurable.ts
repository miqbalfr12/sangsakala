import { ArrowResult, ITargetFaceStrategy, KeypadButtonDef, ScoreMetrics, TieBreakerColumnDef } from "../types";
import { createEmptyArrowResult, normalizeRawArrow } from "../base";

export interface CustomTargetFaceConfig {
  type: string;
  name: string;
  maxArrowValue: number;
  hasInnerBullseye: boolean;
  bullseyeValue?: number;
  defaultArrowsPerRambahan?: number;
  tieBreakerHierarchy?: string[]; // misal: ['total', 'jmlPlus', 'jml8', 'jml7']
  keypadButtons?: KeypadButtonDef[];
}

export class ConfigurableTargetFaceStrategy implements ITargetFaceStrategy {
  readonly type: string;
  readonly name: string;
  readonly maxArrowValue: number;
  readonly hasInnerBullseye: boolean;
  readonly defaultArrowsPerRambahan: number;
  private bullseyeValue: number;
  private tieBreakerHierarchy: string[];
  private customKeypad?: KeypadButtonDef[];

  constructor(cfg: CustomTargetFaceConfig) {
    this.type = cfg.type.toUpperCase();
    this.name = cfg.name || `Kustom Sasaran (${this.type})`;
    this.maxArrowValue = cfg.maxArrowValue || 10;
    this.hasInnerBullseye = !!cfg.hasInnerBullseye;
    this.bullseyeValue = cfg.bullseyeValue ?? this.maxArrowValue;
    this.defaultArrowsPerRambahan = cfg.defaultArrowsPerRambahan || 6;
    this.tieBreakerHierarchy = cfg.tieBreakerHierarchy || ["total", "jmlPlus", "jml10", "jml9"];
    this.customKeypad = cfg.keypadButtons;
  }

  parseArrow(raw: string | number): ArrowResult {
    const s = normalizeRawArrow(raw);
    const res = createEmptyArrowResult();

    if (!s || s === "M" || s === "0" || s === "-") {
      res.jml0 = 1;
      res.jmlMiss = 1;
      return res;
    }

    if (this.hasInnerBullseye && (s === "+" || s === "X")) {
      res.val = this.bullseyeValue;
      res.isPlus = true;
      res.jmlPlus = 1;
      return res;
    }

    const n = parseInt(s, 10);
    if (!isNaN(n)) {
      const val = Math.max(0, Math.min(this.maxArrowValue, n));
      res.val = val;
      const key = `jml${val}`;
      if (key in res) {
        (res as any)[key] = 1;
      }
      if (val === 0) {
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
    for (const key of this.tieBreakerHierarchy) {
      const diff = (b[key] ?? 0) - (a[key] ?? 0);
      if (diff !== 0) return diff;
    }
    return 0;
  }

  getKeypadConfig(): KeypadButtonDef[] {
    if (this.customKeypad && this.customKeypad.length > 0) {
      return this.customKeypad;
    }

    const buttons: KeypadButtonDef[] = [];
    if (this.hasInnerBullseye) {
      buttons.push({ key: "+", label: "+", value: this.bullseyeValue, isSpecial: true, color: "accent" });
    }
    for (let v = this.maxArrowValue; v >= 1; v--) {
      buttons.push({ key: String(v), label: String(v), value: v, color: "default" });
    }
    buttons.push({ key: "M", label: "M", value: 0, isSpecial: true, color: "danger" });
    return buttons;
  }

  getTieBreakerColumns(): TieBreakerColumnDef[] {
    return this.tieBreakerHierarchy.map((key, idx) => ({
      id: key,
      label: key === "total" ? "TOTAL" : key.replace("jml", ""),
      tooltip: `Pemecah Seri Prioritas ${idx + 1}`,
      priority: idx + 1,
    }));
  }
}
