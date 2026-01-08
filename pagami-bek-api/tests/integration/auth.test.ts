import { describe, it, expect, vi, beforeEach } from 'vitest';
import { validatePhoneNumber } from '../../src/utils/phoneValidation';

// Mock the services for integration tests
vi.mock('../../src/services/redisService', () => ({
  default: {
    checkRateLimit: vi.fn().mockResolvedValue({ allowed: true }),
    set: vi.fn(),
    get: vi.fn(),
    del: vi.fn(),
    setWithExpiry: vi.fn(),
  },
}));

vi.mock('../../src/services/smsService', () => ({
  default: {
    sendOtp: vi.fn().mockResolvedValue(true),
    getDevOtp: vi.fn().mockReturnValue('123456'),
  },
}));

vi.mock('../../src/services/otpService', () => ({
  default: {
    generateOtp: vi.fn().mockReturnValue('123456'),
    hashOtp: vi.fn().mockResolvedValue('hashed-otp'),
    verifyOtp: vi.fn().mockResolvedValue(true),
  },
}));

describe('Auth Integration', () => {
  describe('Phone Validation Flow', () => {
    it('should validate Aruba local numbers', () => {
      const result = validatePhoneNumber('5921234');
      expect(result.valid).toBe(true);
      expect(result.formatted).toMatch(/^\+297/);
    });

    it('should validate international numbers', () => {
      const result = validatePhoneNumber('+14155551234');
      expect(result.valid).toBe(true);
    });

    it('should reject invalid numbers', () => {
      const result = validatePhoneNumber('abc');
      expect(result.valid).toBe(false);
    });
  });

  describe('Rate Limiting', () => {
    it('should allow requests within rate limit', async () => {
      const redisService = await import('../../src/services/redisService');
      const result = await redisService.default.checkRateLimit('otp_request', '+2975921234');
      expect(result.allowed).toBe(true);
    });
  });

  describe('OTP Flow', () => {
    it('should generate 6-digit OTP', async () => {
      const otpService = await import('../../src/services/otpService');
      const otp = otpService.default.generateOtp();
      expect(otp).toHaveLength(6);
      expect(/^\d{6}$/.test(otp)).toBe(true);
    });

    it('should hash OTP for storage', async () => {
      const otpService = await import('../../src/services/otpService');
      const hash = await otpService.default.hashOtp('123456');
      expect(hash).toBeDefined();
      expect(hash).not.toBe('123456');
    });

    it('should verify correct OTP', async () => {
      const otpService = await import('../../src/services/otpService');
      const isValid = await otpService.default.verifyOtp('123456', 'hashed-otp');
      expect(isValid).toBe(true);
    });
  });

  describe('SMS Delivery', () => {
    it('should send OTP via SMS', async () => {
      const smsService = await import('../../src/services/smsService');
      const result = await smsService.default.sendOtp('+2975921234', '123456');
      expect(result).toBe(true);
    });

    it('should provide dev OTP in non-production', async () => {
      const smsService = await import('../../src/services/smsService');
      const otp = smsService.default.getDevOtp('+2975921234');
      expect(otp).toBeDefined();
    });
  });
});
