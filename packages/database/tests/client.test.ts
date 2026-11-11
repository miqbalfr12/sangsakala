import { describe, expect, it } from "vitest";
import {
  DEFAULT_POOL_CONFIG,
  createDatabaseClient,
  db,
  queryClient,
  events,
} from "../src";

describe("@sangsakala/database Package", () => {
  it("memiliki konfigurasi default high-concurrency pool (max: 25, idle: 15s)", () => {
    expect(DEFAULT_POOL_CONFIG.max).toBe(25);
    expect(DEFAULT_POOL_CONFIG.idle_timeout).toBe(15);
    expect(DEFAULT_POOL_CONFIG.connect_timeout).toBe(10);
  });

  it("meng-export singleton db instance dan queryClient", () => {
    expect(db).toBeDefined();
    expect(queryClient).toBeDefined();
    expect(events).toBeDefined();
  });

  it("dapat membuat database client baru via factory function", () => {
    const custom = createDatabaseClient("postgresql://user:pass@localhost:5432/test_db", {
      max: 5,
      idle_timeout: 10,
    });
    expect(custom.db).toBeDefined();
    expect(custom.client).toBeDefined();
    custom.client.end(); // Bersihkan resource client
  });
});
