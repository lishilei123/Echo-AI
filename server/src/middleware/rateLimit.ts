interface Bucket {
  count: number;
  resetAt: number;
  lockedUntil?: number;
}

const buckets = new Map<string, Bucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
  locked: boolean;
}

export function loginRateLimit(key: string): RateLimitResult {
  const now = Date.now();
  let b = buckets.get(key);

  if (b?.lockedUntil && b.lockedUntil > now) {
    return { allowed: false, remaining: 0, retryAfterMs: b.lockedUntil - now, locked: true };
  }

  if (!b || b.resetAt < now) {
    b = { count: 0, resetAt: now + 10 * 60 * 1000 };
    buckets.set(key, b);
  }

  if (b.count >= 5) {
    b.lockedUntil = now + 10 * 60 * 1000;
    return { allowed: false, remaining: 0, retryAfterMs: b.lockedUntil - now, locked: true };
  }

  return { allowed: true, remaining: 5 - b.count, retryAfterMs: 0, locked: false };
}

export function noteLoginFailure(key: string): void {
  const b = buckets.get(key);
  if (b) b.count += 1;
}

export function resetLoginAttempts(key: string): void {
  buckets.delete(key);
}

// 上传限速:每用户每分钟最多 20 次。
const uploadWindows = new Map<number, number[]>();
const UPLOAD_LIMIT = 20;
const UPLOAD_WINDOW_MS = 60_000;

export function uploadRateLimit(userId: number): boolean {
  const now = Date.now();
  const hits = (uploadWindows.get(userId) ?? []).filter((t) => now - t < UPLOAD_WINDOW_MS);
  if (hits.length >= UPLOAD_LIMIT) {
    uploadWindows.set(userId, hits);
    return false;
  }
  hits.push(now);
  uploadWindows.set(userId, hits);
  return true;
}

setInterval(() => {
  const now = Date.now();
  for (const [k, b] of buckets) {
    if (b.resetAt < now && (!b.lockedUntil || b.lockedUntil < now)) buckets.delete(k);
  }
}, 60_000).unref();
