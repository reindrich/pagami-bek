"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkRateLimit = checkRateLimit;
exports.incrementRateLimit = incrementRateLimit;
exports.resetRateLimit = resetRateLimit;
exports.blacklistToken = blacklistToken;
exports.isTokenBlacklisted = isTokenBlacklisted;
exports.setTempData = setTempData;
exports.getTempData = getTempData;
exports.deleteTempData = deleteTempData;
exports.checkHealth = checkHealth;
exports.closeRedis = closeRedis;
const ioredis_1 = __importDefault(require("ioredis"));
// Redis client
let redis = null;
function getRedis() {
    if (!redis) {
        const url = process.env.REDIS_URL || 'redis://localhost:6379';
        redis = new ioredis_1.default(url);
        redis.on('connect', () => {
            console.log('🔴 Redis connected');
        });
        redis.on('error', (err) => {
            console.error('Redis error:', err);
        });
    }
    return redis;
}
const RATE_LIMITS = {
    otp_request: { maxAttempts: 3, windowSeconds: 60 * 15 }, // 3 OTP requests per 15 minutes
    otp_verify: { maxAttempts: 5, windowSeconds: 60 * 5 }, // 5 verify attempts per 5 minutes
    pin_verify: { maxAttempts: 5, windowSeconds: 60 * 15 }, // 5 PIN attempts per 15 minutes
    ip_requests: { maxAttempts: 100, windowSeconds: 60 }, // 100 requests per minute per IP
    request_create: { maxAttempts: 10, windowSeconds: 60 * 60 }, // 10 payment requests per hour
    reminder_send: { maxAttempts: 5, windowSeconds: 60 * 60 * 24 }, // 5 reminders per day
};
// Check rate limit
async function checkRateLimit(type, identifier) {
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
async function incrementRateLimit(type, identifier) {
    const client = getRedis();
    const config = RATE_LIMITS[type];
    const key = `ratelimit:${type}:${identifier}`;
    const pipeline = client.pipeline();
    pipeline.incr(key);
    pipeline.expire(key, config.windowSeconds);
    await pipeline.exec();
}
// Reset rate limit (e.g., after successful login)
async function resetRateLimit(type, identifier) {
    const client = getRedis();
    const key = `ratelimit:${type}:${identifier}`;
    await client.del(key);
}
// Blacklist token (for logout)
async function blacklistToken(token, expiresInSeconds) {
    const client = getRedis();
    await client.setex(`blacklist:${token}`, expiresInSeconds, '1');
}
// Check if token is blacklisted
async function isTokenBlacklisted(token) {
    const client = getRedis();
    const result = await client.get(`blacklist:${token}`);
    return result !== null;
}
// Store temporary data (e.g., pending registration)
async function setTempData(key, data, expiresInSeconds) {
    const client = getRedis();
    await client.setex(`temp:${key}`, expiresInSeconds, JSON.stringify(data));
}
// Get temporary data
async function getTempData(key) {
    const client = getRedis();
    const data = await client.get(`temp:${key}`);
    return data ? JSON.parse(data) : null;
}
// Delete temporary data
async function deleteTempData(key) {
    const client = getRedis();
    await client.del(`temp:${key}`);
}
// Health check
async function checkHealth() {
    try {
        const client = getRedis();
        await client.ping();
        return true;
    }
    catch {
        return false;
    }
}
// Graceful shutdown
async function closeRedis() {
    if (redis) {
        await redis.quit();
        redis = null;
        console.log('Redis connection closed');
    }
}
exports.default = {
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
//# sourceMappingURL=redisService.js.map