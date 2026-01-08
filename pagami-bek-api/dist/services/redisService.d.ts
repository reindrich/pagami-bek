interface RateLimitConfig {
    maxAttempts: number;
    windowSeconds: number;
}
declare const RATE_LIMITS: Record<string, RateLimitConfig>;
export declare function checkRateLimit(type: keyof typeof RATE_LIMITS, identifier: string): Promise<{
    allowed: boolean;
    remaining: number;
    resetIn: number;
}>;
export declare function incrementRateLimit(type: keyof typeof RATE_LIMITS, identifier: string): Promise<void>;
export declare function resetRateLimit(type: keyof typeof RATE_LIMITS, identifier: string): Promise<void>;
export declare function blacklistToken(token: string, expiresInSeconds: number): Promise<void>;
export declare function isTokenBlacklisted(token: string): Promise<boolean>;
export declare function setTempData<T>(key: string, data: T, expiresInSeconds: number): Promise<void>;
export declare function getTempData<T>(key: string): Promise<T | null>;
export declare function deleteTempData(key: string): Promise<void>;
export declare function checkHealth(): Promise<boolean>;
export declare function closeRedis(): Promise<void>;
declare const _default: {
    checkRateLimit: typeof checkRateLimit;
    incrementRateLimit: typeof incrementRateLimit;
    resetRateLimit: typeof resetRateLimit;
    blacklistToken: typeof blacklistToken;
    isTokenBlacklisted: typeof isTokenBlacklisted;
    setTempData: typeof setTempData;
    getTempData: typeof getTempData;
    deleteTempData: typeof deleteTempData;
    checkHealth: typeof checkHealth;
    closeRedis: typeof closeRedis;
};
export default _default;
//# sourceMappingURL=redisService.d.ts.map