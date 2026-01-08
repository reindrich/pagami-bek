import Redis from 'ioredis';

// Redis client
let redis: Redis | null = null;

function getRedis(): Redis {
  if (!redis) {
    const url = process.env.REDIS_URL || 'redis://localhost:6379';
    redis = new Redis(url);
    
    redis.on('connect', () => {
      console.log('🔴 Redis connected');
    });
    
    redis.on('error', (err) => {
      console.error('Redis error:', err);
    });
  }
  return redis;
}

// Rate limit configuration
interface RateLimitConfig {
  maxAttempts: number;
  windowSeconds: number;
}

const RATE_LIMITS: Record<string, RateLimitConfig> = {
  otp_request: { maxAttempts: 3, windowSeconds: 60 * 15 }, // 3 OTP requests per 15 minutes
  otp_verify: { maxAttempts: 5, windowSeconds: 60 * 5 },    // 5 verify attempts per 5 minutes
  pin_verify: { maxAttempts: 5, windowSeconds: 60 * 15 },   // 5 PIN attempts per 15 minutes
  ip_requests: { maxAttempts: 100, windowSeconds: 60 },     // 100 requests per minute per IP
  request_create: { maxAttempts: 10, windowSeconds: 60 * 60 }, // 10 payment requests per hour
  reminder_send: { maxAttempts: 5, windowSeconds: 60 * 60 * 24 }, // 5 reminders per day
};

// Check rate limit
export async function checkRateLimit(
  type: keyof typeof RATE_LIMITS,
  identifier: string
): Promise<{ allowed: boolean; remaining: number; resetIn: number }> {
  const client = getRedis();
  const config = RATE_LIMITS[type];
  const key = `ratelimit:${type}:${identifier}`;
  
  const current = await client.get(key);
  const count = current ? parseInt(current, 10) : 0;
  
  if (count >= config.maxAttempts) {
    const ttl = await client.ttl(key);
    return {
      allowed: false,
      remaining: 0,
      resetIn: ttl > 0 ? ttl : config.windowSeconds,
    };
  }
  
  return {
    allowed: true,
    remaining: config.maxAttempts - count - 1,
    resetIn: config.windowSeconds,
  };
}

// Increment rate limit counter
export async function incrementRateLimit(
  type: keyof typeof RATE_LIMITS,
  identifier: string
): Promise<void> {
  const client = getRedis();
  const config = RATE_LIMITS[type];
  const key = `ratelimit:${type}:${identifier}`;
  
  const pipeline = client.pipeline();
  pipeline.incr(key);
  pipeline.expire(key, config.windowSeconds);
  await pipeline.exec();
}

// Reset rate limit (e.g., after successful login)
export async function resetRateLimit(
  type: keyof typeof RATE_LIMITS,
  identifier: string
): Promise<void> {
  const client = getRedis();
  const key = `ratelimit:${type}:${identifier}`;
  await client.del(key);
}

// Blacklist token (for logout)
export async function blacklistToken(
  token: string,
  expiresInSeconds: number
): Promise<void> {
  const client = getRedis();
  await client.setex(`blacklist:${token}`, expiresInSeconds, '1');
}

// Check if token is blacklisted
export async function isTokenBlacklisted(token: string): Promise<boolean> {
  const client = getRedis();
  const result = await client.get(`blacklist:${token}`);
  return result !== null;
}

// Store temporary data (e.g., pending registration)
export async function setTempData<T>(
  key: string,
  data: T,
  expiresInSeconds: number
): Promise<void> {
  const client = getRedis();
  await client.setex(`temp:${key}`, expiresInSeconds, JSON.stringify(data));
}

// Get temporary data
export async function getTempData<T>(key: string): Promise<T | null> {
  const client = getRedis();
  const data = await client.get(`temp:${key}`);
  return data ? JSON.parse(data) : null;
}

// Delete temporary data
export async function deleteTempData(key: string): Promise<void> {
  const client = getRedis();
  await client.del(`temp:${key}`);
}

// Health check
export async function checkHealth(): Promise<boolean> {
  try {
    const client = getRedis();
    await client.ping();
    return true;
  } catch {
    return false;
  }
}

// Graceful shutdown
export async function closeRedis(): Promise<void> {
  if (redis) {
    await redis.quit();
    redis = null;
    console.log('Redis connection closed');
  }
}

export default {
  checkRateLimit,
  incrementRateLimit,
  resetRateLimit,
  blacklistToken,
  isTokenBlacklisted,
  setTempData,
  getTempData,
  deleteTempData,
  checkHealth,
  closeRedis,
};
