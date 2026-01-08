import { describe, it, expect, vi } from 'vitest';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  getRefreshTokenExpiry,
} from '../../src/services/tokenService';

describe('tokenService', () => {
  const userId = 'user-123';
  const sessionId = 'session-456';

  describe('generateAccessToken', () => {
    it('should generate a valid JWT access token', () => {
      const token = generateAccessToken(userId, sessionId);
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT format
    });

    it('should include correct payload', () => {
      const token = generateAccessToken(userId, sessionId);
      const payload = verifyAccessToken(token);
      
      expect(payload).not.toBeNull();
      expect(payload?.userId).toBe(userId);
      expect(payload?.sessionId).toBe(sessionId);
      expect(payload?.type).toBe('access');
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate a valid JWT refresh token', () => {
      const token = generateRefreshToken(userId, sessionId);
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3);
    });

    it('should include correct payload', () => {
      const token = generateRefreshToken(userId, sessionId);
      const payload = verifyRefreshToken(token);
      
      expect(payload).not.toBeNull();
      expect(payload?.userId).toBe(userId);
      expect(payload?.sessionId).toBe(sessionId);
      expect(payload?.type).toBe('refresh');
    });
  });

  describe('verifyAccessToken', () => {
    it('should return payload for valid access token', () => {
      const token = generateAccessToken(userId, sessionId);
      const payload = verifyAccessToken(token);
      
      expect(payload).not.toBeNull();
      expect(payload?.userId).toBe(userId);
    });

    it('should return null for invalid token', () => {
      const payload = verifyAccessToken('invalid-token');
      expect(payload).toBeNull();
    });

    it('should return null for refresh token', () => {
      const refreshToken = generateRefreshToken(userId, sessionId);
      const payload = verifyAccessToken(refreshToken);
      expect(payload).toBeNull();
    });

    it('should return null for expired token', () => {
      // Create a token that's already expired by manipulating the time
      vi.useFakeTimers();
      const token = generateAccessToken(userId, sessionId);
      
      // Advance time by 20 minutes (past 15m expiry)
      vi.advanceTimersByTime(20 * 60 * 1000);
      
      const payload = verifyAccessToken(token);
      expect(payload).toBeNull();
      
      vi.useRealTimers();
    });
  });

  describe('verifyRefreshToken', () => {
    it('should return payload for valid refresh token', () => {
      const token = generateRefreshToken(userId, sessionId);
      const payload = verifyRefreshToken(token);
      
      expect(payload).not.toBeNull();
      expect(payload?.userId).toBe(userId);
    });

    it('should return null for access token', () => {
      const accessToken = generateAccessToken(userId, sessionId);
      const payload = verifyRefreshToken(accessToken);
      expect(payload).toBeNull();
    });
  });

  describe('getRefreshTokenExpiry', () => {
    it('should return a date 30 days in the future', () => {
      const expiry = getRefreshTokenExpiry();
      const now = new Date();
      const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      
      // Allow 1 second tolerance
      expect(Math.abs(expiry.getTime() - thirtyDaysFromNow.getTime())).toBeLessThan(1000);
    });
  });
});
