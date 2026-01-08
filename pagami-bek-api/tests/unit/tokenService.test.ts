import { describe, it, expect, beforeEach } from 'vitest';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  decodeToken,
  getRefreshTokenExpiry,
  config,
} from '../../src/services/tokenService';

describe('Token Service', () => {
  const testUserId = 'user-123';
  const testSessionId = 'session-456';

  describe('generateAccessToken', () => {
    it('should generate a valid access token', () => {
      const token = generateAccessToken(testUserId, testSessionId);
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT format
    });

    it('should generate tokens with correct payload', () => {
      const token = generateAccessToken(testUserId, testSessionId);
      const decoded = decodeToken(token);
      
      expect(decoded).toBeDefined();
      expect(decoded?.userId).toBe(testUserId);
      expect(decoded?.sessionId).toBe(testSessionId);
      expect(decoded?.type).toBe('access');
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate a valid refresh token', () => {
      const token = generateRefreshToken(testUserId, testSessionId);
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3);
    });

    it('should generate tokens with correct payload', () => {
      const token = generateRefreshToken(testUserId, testSessionId);
      const decoded = decodeToken(token);
      
      expect(decoded).toBeDefined();
      expect(decoded?.userId).toBe(testUserId);
      expect(decoded?.sessionId).toBe(testSessionId);
      expect(decoded?.type).toBe('refresh');
    });
  });

  describe('verifyAccessToken', () => {
    it('should verify valid access token', () => {
      const token = generateAccessToken(testUserId, testSessionId);
      const payload = verifyAccessToken(token);
      
      expect(payload).toBeDefined();
      expect(payload?.userId).toBe(testUserId);
      expect(payload?.sessionId).toBe(testSessionId);
    });

    it('should return null for invalid token', () => {
      const payload = verifyAccessToken('invalid-token');
      expect(payload).toBeNull();
    });

    it('should return null for refresh token', () => {
      const refreshToken = generateRefreshToken(testUserId, testSessionId);
      const payload = verifyAccessToken(refreshToken);
      expect(payload).toBeNull();
    });
  });

  describe('verifyRefreshToken', () => {
    it('should verify valid refresh token', () => {
      const token = generateRefreshToken(testUserId, testSessionId);
      const payload = verifyRefreshToken(token);
      
      expect(payload).toBeDefined();
      expect(payload?.userId).toBe(testUserId);
      expect(payload?.sessionId).toBe(testSessionId);
    });

    it('should return null for invalid token', () => {
      const payload = verifyRefreshToken('invalid-token');
      expect(payload).toBeNull();
    });

    it('should return null for access token', () => {
      const accessToken = generateAccessToken(testUserId, testSessionId);
      const payload = verifyRefreshToken(accessToken);
      expect(payload).toBeNull();
    });
  });

  describe('getRefreshTokenExpiry', () => {
    it('should return future date', () => {
      const expiry = getRefreshTokenExpiry();
      expect(expiry.getTime()).toBeGreaterThan(Date.now());
    });

    it('should return date 30 days in future', () => {
      const expiry = getRefreshTokenExpiry();
      const expectedMs = config.REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
      const diff = expiry.getTime() - Date.now();
      
      // Allow 1 second tolerance
      expect(diff).toBeGreaterThan(expectedMs - 1000);
      expect(diff).toBeLessThan(expectedMs + 1000);
    });
  });

  describe('decodeToken', () => {
    it('should decode token without verification', () => {
      const token = generateAccessToken(testUserId, testSessionId);
      const decoded = decodeToken(token);
      
      expect(decoded).toBeDefined();
      expect(decoded?.userId).toBe(testUserId);
    });

    it('should return null for invalid token', () => {
      const decoded = decodeToken('not-a-jwt');
      expect(decoded).toBeNull();
    });
  });
});
