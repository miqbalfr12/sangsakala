import { ITargetFaceStrategy } from "./types";
import {
  Ring6Strategy,
  Ring5Strategy,
  MegaMendungStrategy,
  BandulanStrategy,
  RingPutaStrategy,
  PutaStrategy,
  ZhambyStrategy,
  ConfigurableTargetFaceStrategy,
  CustomTargetFaceConfig,
} from "./strategies";

export class TargetFaceRegistry {
  private strategies = new Map<string, ITargetFaceStrategy>();
  private defaultStrategy: ITargetFaceStrategy;

  constructor() {
    this.defaultStrategy = new Ring6Strategy();
    this.register(this.defaultStrategy);
    this.register(new Ring5Strategy());
    this.register(new MegaMendungStrategy());
    this.register(new BandulanStrategy());
    this.register(new RingPutaStrategy());
    this.register(new PutaStrategy());
    this.register(new ZhambyStrategy());
  }

  /**
   * Mendaftarkan strategi sasaran baru ke registry secara dinamis (Plugin Pattern)
   */
  register(strategy: ITargetFaceStrategy): void {
    this.strategies.set(strategy.type.toUpperCase(), strategy);
  }

  /**
   * Mengambil strategi berdasarkan target_face_type.
   * Jika tidak ditemukan, default ke RING_6.
   */
  get(type?: string | null): ITargetFaceStrategy {
    if (!type) return this.defaultStrategy;
    const clean = type.trim().toUpperCase();
    const found = this.strategies.get(clean);
    return found || this.defaultStrategy;
  }

  /**
   * Mendaftarkan atau memperbarui strategi kustom berbasis konfigurasi JSON dinamis
   */
  registerCustom(config: CustomTargetFaceConfig): ITargetFaceStrategy {
    const strat = new ConfigurableTargetFaceStrategy(config);
    this.register(strat);
    return strat;
  }

  /**
   * Mendapatkan daftar seluruh tipe sasaran yang terdaftar
   */
  list(): ITargetFaceStrategy[] {
    return Array.from(this.strategies.values());
  }

  /**
   * Memeriksa apakah suatu tipe sasaran sudah terdaftar
   */
  has(type: string): boolean {
    return this.strategies.has(type.trim().toUpperCase());
  }
}

/**
 * Singleton instance SSOT untuk TargetFaceRegistry
 */
export const targetFaceRegistry = new TargetFaceRegistry();
