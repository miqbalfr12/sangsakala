import { beforeEach, describe, expect, it } from "vitest";
import {
  checkRateLimit,
  clearPinCache,
  clearRateLimitCache,
  hashPin,
  signAccessToken,
  verifyAccessToken,
  verifyPinWithCache,
} from "../src";

describe("@sangsakala/auth Package", () => {
  beforeEach(() => {
    clearPinCache();
    clearRateLimitCache();
  });

  describe("PIN Verification & Anti-DoS Compound Cache", () => {
    it("memvalidasi PIN dan menyimpan hasil ke dalam in-memory cache pada percobaan kedua", async () => {
      const pin = "123456";
      const role = "DATA_ENTRY";
      const userName = "Wasit Baelz";
      const hash = await hashPin(pin, 8); // Salt round 8 untuk kecepatan unit test

      // Panggilan 1: Belum dicache (menjalankan bcrypt asli)
      const res1 = await verifyPinWithCache(pin, role, hash, userName);
      expect(res1.authorized).toBe(true);
      expect(res1.userName).toBe(userName);
      expect(res1.role).toBe(role);
      expect(res1.isCached).toBe(false);

      // Panggilan 2: Diambil dari in-memory cache (sangat cepat, 0.01ms tanpa CPU load)
      const res2 = await verifyPinWithCache(pin, role, hash, userName);
      expect(res2.authorized).toBe(true);
      expect(res2.isCached).toBe(true);
    });

    it("menolak PIN yang salah dan tidak menyimpannya ke dalam cache sukses", async () => {
      const hash = await hashPin("654321", 8);
      const res = await verifyPinWithCache("999999", "RUNNER", hash, "Runner A");
      expect(res.authorized).toBe(false);
      expect(res.isCached).toBe(false);
    });
  });

  describe("IP Rate Limiter", () => {
    it("membatasi request setelah mencapai batas maksimal percobaan (default: 10)", () => {
      const ip = "192.168.1.100";

      // 10 percobaan pertama diizinkan
      for (let i = 0; i < 10; i++) {
        const check = checkRateLimit(ip, 10, 60000);
        expect(check.allowed).toBe(true);
      }

      // Percobaan ke-11 diblokir
      const blocked = checkRateLimit(ip, 10, 60000);
      expect(blocked.allowed).toBe(false);
      expect(blocked.remaining).toBe(0);
    });
  });

  describe("JWT Token Utilities", () => {
    it("dapat membuat access token dan memvalidasi payload kembali", () => {
      const payload = {
        userId: "user-123",
        name: "Kang Iqbal Lead",
        role: "SUPERADMIN",
        eventId: "event-ihc-2026",
      };

      const token = signAccessToken(payload, "test-secret-key", "1h");
      expect(token).toBeDefined();

      const decoded = verifyAccessToken(token, "test-secret-key");
      expect(decoded).not.toBeNull();
      expect(decoded?.userId).toBe("user-123");
      expect(decoded?.name).toBe("Kang Iqbal Lead");
      expect(decoded?.role).toBe("SUPERADMIN");
      expect(decoded?.eventId).toBe("event-ihc-2026");
    });

    it("mengembalikan null jika token diverifikasi dengan secret yang salah atau rusak", () => {
      const payload = { userId: "u1", name: "User", role: "RUNNER" };
      const token = signAccessToken(payload, "secret-a");
      const verified = verifyAccessToken(token, "secret-b-wrong");
      expect(verified).toBeNull();
    });
  });
});
