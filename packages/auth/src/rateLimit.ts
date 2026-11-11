interface RateLimitRecord {
  count: number;
  resetTime: number;
}

const rateLimitMap = new Map<string, RateLimitRecord>();

export const DEFAULT_MAX_ATTEMPTS = 10;
export const DEFAULT_WINDOW_MS = 60 * 1000; // 1 Menit

/**
 * Memeriksa limit percobaan (rate limiter) berdasarkan key (misal: IP address atau user ID)
 */
export function checkRateLimit(
  key: string,
  maxAttempts: number = DEFAULT_MAX_ATTEMPTS,
  windowMs: number = DEFAULT_WINDOW_MS
): { allowed: boolean; remaining: number; resetTime: number } {
  const now = Date.now();
  const record = rateLimitMap.get(key);

  if (!record || record.resetTime <= now) {
    const resetTime = now + windowMs;
    rateLimitMap.set(key, { count: 1, resetTime });
    return {
      allowed: true,
      remaining: maxAttempts - 1,
      resetTime,
    };
  }

  record.count += 1;
  const remaining = Math.max(0, maxAttempts - record.count);
  const allowed = record.count <= maxAttempts;

  return {
    allowed,
    remaining,
    resetTime: record.resetTime,
  };
}

/**
 * Membersihkan seluruh state rate limiter
 */
export function clearRateLimitCache(): void {
  rateLimitMap.clear();
}
