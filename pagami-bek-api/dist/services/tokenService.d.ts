interface TokenPayload {
    userId: string;
    sessionId: string;
    type: 'access' | 'refresh';
}
interface AccessTokenPayload extends TokenPayload {
    type: 'access';
}
interface RefreshTokenPayload extends TokenPayload {
    type: 'refresh';
}
export declare function generateAccessToken(userId: string, sessionId: string): string;
export declare function generateRefreshToken(userId: string, sessionId: string): string;
export declare function verifyAccessToken(token: string): AccessTokenPayload | null;
export declare function verifyRefreshToken(token: string): RefreshTokenPayload | null;
export declare function decodeToken(token: string): TokenPayload | null;
export declare function getRefreshTokenExpiry(): Date;
export declare const config: {
    ACCESS_TOKEN_EXPIRY: string;
    REFRESH_TOKEN_EXPIRY_DAYS: number;
};
declare const _default: {
    generateAccessToken: typeof generateAccessToken;
    generateRefreshToken: typeof generateRefreshToken;
    verifyAccessToken: typeof verifyAccessToken;
    verifyRefreshToken: typeof verifyRefreshToken;
    decodeToken: typeof decodeToken;
    getRefreshTokenExpiry: typeof getRefreshTokenExpiry;
    config: {
        ACCESS_TOKEN_EXPIRY: string;
        REFRESH_TOKEN_EXPIRY_DAYS: number;
    };
};
export default _default;
//# sourceMappingURL=tokenService.d.ts.map