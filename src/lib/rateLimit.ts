// src/lib/rateLimit.ts

interface RateBucket {
  count: number;
  resetAt: number;
}

const ipBuckets = new Map<string, RateBucket>();

// Daily global spend tracker (resets every 24h UTC)
let currentDayKey = new Date().toISOString().slice(0, 10);
let dailyRequestsUsed = 0;

// At ~1,000 input + 500 output tokens on Gemini 2.5 Flash, each call costs ~$0.0005.
// 2,000 requests/day = ~$1.00 max worst-case spend (well below the $5.00/day hard cap).
const MAX_DAILY_REQUESTS = Number(process.env.DAILY_LLM_REQUEST_CAP) || 2000;
const IP_WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_IP_PER_MIN = 10;

export function checkAbuseAndSpendCap(ip: string): {
  allowed: boolean;
  reason?: string;
  status?: number;
} {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== currentDayKey) {
    currentDayKey = today;
    dailyRequestsUsed = 0;
  }

  // 1. Hard daily spend cap check
  if (dailyRequestsUsed >= MAX_DAILY_REQUESTS) {
    return {
      allowed: false,
      reason:
        'Daily AI intake capacity reached to protect our $5/day budget cap. Please use the manual workload form below.',
      status: 503,
    };
  }

  // 2. Per-IP sliding window check
  const now = Date.now();
  const bucket = ipBuckets.get(ip);

  if (!bucket || now > bucket.resetAt) {
    ipBuckets.set(ip, { count: 1, resetAt: now + IP_WINDOW_MS });
  } else {
    if (bucket.count >= MAX_REQUESTS_PER_IP_PER_MIN) {
      return {
        allowed: false,
        reason: 'Too many requests from your IP. Wait 60 seconds or fill out the manual form directly.',
        status: 429,
      };
    }
    bucket.count += 1;
  }

  dailyRequestsUsed += 1;
  return { allowed: true };
}