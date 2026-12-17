import "server-only";

interface Bucket {
  count: number;
  resetAt: number;
}

const rateLimitGlobal = globalThis as typeof globalThis & {
  visualsecRateLimitBuckets?: Map<string, Bucket>;
};

function getBuckets(): Map<string, Bucket> {
  if (!rateLimitGlobal.visualsecRateLimitBuckets) {
    rateLimitGlobal.visualsecRateLimitBuckets = new Map();
  }
  return rateLimitGlobal.visualsecRateLimitBuckets;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "127.0.0.1";
}

/**
 * In-memory sliding-window rate limiter per IP + action.
 * Note: For horizontally scaled multi-instance production deployments, back this
 * limiter with a shared store such as Redis.
 */
export function checkRateLimit(
  request: Request,
  action: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSeconds: number } {
  const ip = getClientIp(request);
  const key = `${action}:${ip}`;
  const now = Date.now();
  const buckets = getBuckets();

  // Opportunistic cleanup to keep memory bounded
  if (buckets.size > 5000) {
    for (const [k, b] of buckets.entries()) {
      if (b.resetAt <= now) buckets.delete(k);
    }
  }

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
