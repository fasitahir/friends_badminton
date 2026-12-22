/**
 * Zero-infra sliding-window in-memory login rate limiter.
 *
 * Designed with a minimal synchronous/async-friendly surface so it can be
 * swapped for a distributed store (e.g. Upstash Redis) without touching callers.
 */

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 8;
const MAX_KEYS = 5_000;

const attempts = new Map<string, number[]>();

function prune(key: string, now: number): number[] {
  const list = attempts.get(key);
  if (!list) return [];
  const fresh = list.filter((ts) => now - ts < WINDOW_MS);
  if (fresh.length === 0) {
    attempts.delete(key);
  } else {
    attempts.set(key, fresh);
  }
  return fresh;
}

export function buildLoginLimitKey(ip: string | null | undefined, username: string): string {
  const cleanIp = (ip || "unknown").split(",")[0].trim().toLowerCase() || "unknown";
  const cleanUser = username.trim().toLowerCase().slice(0, 100);
  return `${cleanIp}:${cleanUser}`;
}

export function checkLoginRateLimit(
  key: string,
  now = Date.now()
): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const recent = prune(key, now);
  if (recent.length >= MAX_ATTEMPTS) {
    const oldest = recent[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000));
    return { allowed: false, retryAfterSeconds };
  }
  return { allowed: true };
}

export function recordFailedLogin(key: string, now = Date.now()): void {
  if (attempts.size >= MAX_KEYS && !attempts.has(key)) {
    // Evict oldest entry to bound memory usage under spray attacks.
    const firstKey = attempts.keys().next().value;
    if (firstKey !== undefined) attempts.delete(firstKey);
  }
  const recent = prune(key, now);
  recent.push(now);
  attempts.set(key, recent);
}

export function clearLoginAttempts(key: string): void {
  attempts.delete(key);
}

export function resetAllLoginRateLimits(): void {
  attempts.clear();
}

/** Small constant delay on failed login to blunt brute-force & timing probes. */
export function delayFailedLogin(ms = 350): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
