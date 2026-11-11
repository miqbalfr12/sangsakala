import bcrypt from "bcryptjs";
import { PinAuthResult } from "@sangsakala/types";

interface PinCacheEntry {
  authorized: boolean;
  userName: string;
  role: string;
  expiresAt: number;
}

// In-Memory cache compound key `${pin}:${role}` untuk memangkas CPU DoS bcrypt saat lonjakan turnamen
const pinVerificationCache = new Map<string, PinCacheEntry>();

export const DEFAULT_PIN_CACHE_TTL_MS = 10 * 60 * 1000; // 10 Menit

/**
 * Hash PIN baru menggunakan bcrypt
 */
export async function hashPin(pin: string, saltRounds: number = 10): Promise<string> {
  return bcrypt.hash(pin, saltRounds);
}

/**
 * Verifikasi PIN wasit/panitia dengan layer proteksi in-memory compound cache
 */
export async function verifyPinWithCache(
  pin: string,
  role: string,
  storedHash: string,
  userName: string,
  options: { ttlMs?: number } = {}
): Promise<PinAuthResult> {
  const cacheKey = `${pin}:${role}`;
  const now = Date.now();
  const cached = pinVerificationCache.get(cacheKey);

  if (cached && cached.expiresAt > now) {
    return {
      authorized: cached.authorized,
      userName: cached.userName,
      role: cached.role,
      isCached: true,
    };
  }

  // Jika tidak di cache, eksekusi komparasi bcrypt asli
  const isMatch = await bcrypt.compare(pin, storedHash);
  const ttl = options.ttlMs ?? DEFAULT_PIN_CACHE_TTL_MS;

  if (isMatch) {
    pinVerificationCache.set(cacheKey, {
      authorized: true,
      userName,
      role,
      expiresAt: now + ttl,
    });
    return { authorized: true, userName, role, isCached: false };
  }

  return { authorized: false, userName: "", role: "", isCached: false };
}

/**
 * Bersihkan seluruh isi cache verifikasi PIN
 */
export function clearPinCache(): void {
  pinVerificationCache.clear();
}

/**
 * Prune entri cache yang sudah kedaluwarsa
 */
export function prunePinCache(): void {
  const now = Date.now();
  for (const [key, entry] of pinVerificationCache.entries()) {
    if (entry.expiresAt <= now) {
      pinVerificationCache.delete(key);
    }
  }
}
