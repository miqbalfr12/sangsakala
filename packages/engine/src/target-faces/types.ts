/**
 * Kontrak tipe data resmi untuk modul Target Faces (Profil Sasaran Panahan)
 * Mendukung 7 profil bawaan resmi dan string kustom untuk sasaran baru di masa depan.
 */

export type CanonicalTargetFaceType =
  | "RING_6"
  | "RING_5"
  | "MEGA_MENDUNG"
  | "RING_PUTA"
  | "BANDULAN"
  | "PUTA"
  | "ZHAMBY";

export type TargetFaceType = CanonicalTargetFaceType | (string & {});

/**
 * Hasil parsing 1 anak panah
 */
export interface ArrowResult {
  /** Nilai poin anak panah (0..10) */
  val: number;
  /** True jika panah adalah Inner Bullseye / Ten-Plus ('+' atau 'X') */
  isPlus: boolean;
  /** Hitungan panah Inner Ten (+) */
  jmlPlus: number;
  /** Hitungan panah nilai 10 */
  jml10: number;
  /** Hitungan panah nilai 9 */
  jml9: number;
  /** Hitungan panah nilai 8 */
  jml8: number;
  /** Hitungan panah nilai 7 */
  jml7: number;
  /** Hitungan panah nilai 6 */
  jml6: number;
  /** Hitungan panah nilai 5 */
  jml5: number;
  /** Hitungan panah nilai 4 */
  jml4: number;
  /** Hitungan panah nilai 3 */
  jml3: number;
  /** Hitungan panah nilai 2 */
  jml2: number;
  /** Hitungan panah nilai 1 (Hit) */
  jml1: number;
  /** Hitungan panah nilai 0 / Meleset (Miss) */
  jml0: number;
  /** Alias jml0 untuk kenyamanan kueri */
  jmlMiss: number;
}

/**
 * Metrik akumulasi skor seorang peserta untuk penghitungan peringkat dan pemecah seri
 */
export interface ScoreMetrics {
  total: number;
  jmlPlus: number;
  jml10: number;
  jml9: number;
  jml8: number;
  jml7: number;
  jml6: number;
  jml5: number;
  jml4: number;
  jml3: number;
  jml2: number;
  jml1: number;
  jml0: number;
  jmlMiss: number;
  [key: string]: number;
}

/**
 * Definisi tombol keypad layar sentuh untuk wasit / runner / data-entry
 */
export interface KeypadButtonDef {
  key: string;
  label: string;
  value: number;
  isSpecial?: boolean;
  color?: "default" | "accent" | "warning" | "danger";
}

/**
 * Definisi kolom pemecah seri untuk tabel klasemen
 */
export interface TieBreakerColumnDef {
  id: string;
  label: string;
  tooltip: string;
  priority: number;
}

/**
 * Antarmuka Strategi Sasaran Polimorfik (Polymorphic Target Face Strategy)
 */
export interface ITargetFaceStrategy {
  readonly type: TargetFaceType;
  readonly name: string;
  readonly maxArrowValue: number;
  readonly hasInnerBullseye: boolean;
  readonly defaultArrowsPerRambahan: number;

  /** Mengonversi input teks/angka dari wasit menjadi struktur ArrowResult */
  parseArrow(raw: string | number): ArrowResult;

  /**
   * Membandingkan dua skor metrik untuk menentukan peringkat.
   * Return < 0 jika A lebih unggul dari B (A naik ke atas).
   * Return > 0 jika B lebih unggul dari A (B naik ke atas).
   * Return 0 jika identik sama (memerlukan Shootoff).
   */
  compareTieBreaker(a: ScoreMetrics, b: ScoreMetrics): number;

  /** Mendapatkan konfigurasi layout tombol keypad layar sentuh */
  getKeypadConfig(): KeypadButtonDef[];

  /** Mendapatkan daftar kolom tie-breaker untuk tabel UI */
  getTieBreakerColumns(): TieBreakerColumnDef[];
}
