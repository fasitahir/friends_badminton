import { beforeEach, describe, expect, it } from "vitest";
import {
  buildLoginLimitKey,
  checkLoginRateLimit,
  clearLoginAttempts,
  recordFailedLogin,
  resetAllLoginRateLimits,
} from "@/lib/rate-limit";

describe("login rate limiter", () => {
  beforeEach(() => {
    resetAllLoginRateLimits();
  });

  it("normalizes IP and username into a consistent key", () => {
    expect(buildLoginLimitKey("203.0.113.5, 10.0.0.1", " Admin ")).toBe("203.0.113.5:admin");
    expect(buildLoginLimitKey(null, "Fasi")).toBe("unknown:fasi");
  });

  it("blocks after 8 failed attempts within 15 minutes and unblocks after window", () => {
    const key = buildLoginLimitKey("1.2.3.4", "admin");
    const t0 = 1_700_000_000_000;

    for (let i = 0; i < 8; i++) {
      expect(checkLoginRateLimit(key, t0 + i * 1000).allowed).toBe(true);
      recordFailedLogin(key, t0 + i * 1000);
    }

    const blocked = checkLoginRateLimit(key, t0 + 9_000);
    expect(blocked.allowed).toBe(false);
    if (!blocked.allowed) {
      expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    }

    // After 15 minutes + 1s from oldest attempt, requests are allowed again
    expect(checkLoginRateLimit(key, t0 + 15 * 60 * 1000 + 1000).allowed).toBe(true);
  });

  it("clears attempts after a successful login", () => {
    const key = buildLoginLimitKey("5.6.7.8", "admin");
    const now = Date.now();
    for (let i = 0; i < 8; i++) recordFailedLogin(key, now);
    expect(checkLoginRateLimit(key, now).allowed).toBe(false);

    clearLoginAttempts(key);
    expect(checkLoginRateLimit(key, now).allowed).toBe(true);
  });
});
