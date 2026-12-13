interface RateLimitEntry {
  count: number;
  firstCallAt: number;
}

const store = new Map<string, RateLimitEntry>();

const LIMITS: Record<string, { max: number; windowMs: number }> = {
  ai:      { max: 20,  windowMs: 60_000 },
  search:  { max: 60,  windowMs: 60_000 },
  barcode: { max: 30,  windowMs: 60_000 },
  default: { max: 100, windowMs: 60_000 },
};

export function checkRateLimit(userId: string, action: string): {
  allowed: boolean;
  retryAfterMs?: number;
} {
  const key = `${userId}:${action}`;
  const limit = LIMITS[action] ?? LIMITS.default;
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || now - entry.firstCallAt > limit.windowMs) {
    store.set(key, { count: 1, firstCallAt: now });
    return { allowed: true };
  }

  if (entry.count >= limit.max) {
    const retryAfterMs = limit.windowMs - (now - entry.firstCallAt);
    return { allowed: false, retryAfterMs };
  }

  entry.count += 1;
  return { allowed: true };
}