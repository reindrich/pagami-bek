"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
exports.generateAccessToken = generateAccessToken;
exports.generateRefreshToken = generateRefreshToken;
exports.verifyAccessToken = verifyAccessToken;
exports.verifyRefreshToken = verifyRefreshToken;
exports.decodeToken = decodeToken;
exports.getRefreshTokenExpiry = getRefreshTokenExpiry;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
// Token configuration
const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY_DAYS = 30;
function getJwtSecret() {
    const secret = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET environment variable is required');
    }
    return secret;
}
function getRefreshSecret() {
    const secret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET environment variable is required');
    }
    return secret;
}
// Generate access token
function generateAccessToken(userId, sessionId) {
    const payload = {
        userId,
        sessionId,
        type: 'access',
    };
    return jsonwebtoken_1.default.sign(payload, getJwtSecret(), {
        expiresIn: ACCESS_TOKEN_EXPIRY,
        issuer: 'pagami-bek',
        audience: 'pagami-bek-app',
    });
}
// Generate refresh token
function generateRefreshToken(userId, sessionId) {
    const payload = {
        userId,
        sessionId,
        type: 'refresh',
    };
    return jsonwebtoken_1.default.sign(payload, getRefreshSecret(), {
        expiresIn: `${REFRESH_TOKEN_EXPIRY_DAYS}d`,
        issuer: 'pagami-bek',
        audience: 'pagami-bek-app',
    });
}
// Verify access token
function verifyAccessToken(token) {
    try {
        const payload = jsonwebtoken_1.default.verify(token, getJwtSecret(), {
            issuer: 'pagami-bek',
            audience: 'pagami-bek-app',
        });
        if (payload.type !== 'access') {
            return null;
        }
        return payload;
    }
    catch {
        return null;
    }
}
// Verify refresh token
function verifyRefreshToken(token) {
    try {
        const payload = jsonwebtoken_1.default.verify(token, getRefreshSecret(), {
            issuer: 'pagami-bek',
            audience: 'pagami-bek-app',
        });
        if (payload.type !== 'refresh') {
            return null;
        }
        return payload;
    }
    catch {
        return null;
    }
}
// Decode token without verification (for debugging)
function decodeToken(token) {
    try {
        return jsonwebtoken_1.default.decode(token);
    }
    catch {
        return null;
    }
}
// Get token expiry as Date
function getRefreshTokenExpiry() {
    return new Date(Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
}
exports.config = {
    ACCESS_TOKEN_EXPIRY,
    REFRESH_TOKEN_EXPIRY_DAYS,
};
exports.default = {
    generateAccessToken,
    generateRefreshToken,
    verifyAccessToken,
    verifyRefreshToken,
    decodeToken,
    getRefreshTokenExpiry,
    config: exports.config,
};
//# sourceMappingURL=tokenService.js.map