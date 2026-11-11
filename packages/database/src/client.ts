import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@sangsakala/types";

export interface DatabasePoolOptions {
  max?: number;
  idle_timeout?: number;
  connect_timeout?: number;
}

/**
 * Tuning pool untuk event high-concurrency (lihat MASTER_ARCHITECTURE.md §6.D & RECODE_MASTER_PLAN.md §3.5)
 * - max: 25 (mencegah bottleneck lonjakan input skor & pembayaran)
 * - idle_timeout: 15s (mencegah penumpukan koneksi zombie di server)
 */
export const DEFAULT_POOL_CONFIG: Required<DatabasePoolOptions> = {
  max: 25,
  idle_timeout: 15,
  connect_timeout: 10,
};

/**
 * Factory untuk membuat instance Drizzle DB terisolasi (misal untuk testing atau worker)
 */
export function createDatabaseClient(
  connectionString?: string,
  options: DatabasePoolOptions = {}
) {
  const url =
    connectionString ||
    process.env.DATABASE_URL ||
    "postgresql://sangsakala:sangsakala2026@localhost:5432/sangsakala_v3";

  const client = postgres(url, {
    max: options.max ?? DEFAULT_POOL_CONFIG.max,
    idle_timeout: options.idle_timeout ?? DEFAULT_POOL_CONFIG.idle_timeout,
    connect_timeout: options.connect_timeout ?? DEFAULT_POOL_CONFIG.connect_timeout,
  });

  const dbInstance = drizzle(client, { schema });
  return { db: dbInstance, client };
}

// Default global singleton client untuk aplikasi server (Bun Engine API / Socket)
const defaultUrl =
  process.env.DATABASE_URL ||
  "postgresql://sangsakala:sangsakala2026@localhost:5432/sangsakala_v3";

export const queryClient = postgres(defaultUrl, {
  max: DEFAULT_POOL_CONFIG.max,
  idle_timeout: DEFAULT_POOL_CONFIG.idle_timeout,
  connect_timeout: DEFAULT_POOL_CONFIG.connect_timeout,
});

export const db = drizzle(queryClient, { schema });
