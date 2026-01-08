import { describe, it, expect } from 'vitest';
import { validatePhoneNumber, isArubaNumber, formatForDisplay, maskPhoneNumber } from '../../src/utils/phoneValidation';

describe('phoneValidation', () => {
  describe('validatePhoneNumber', () => {
    it('should validate Aruba local numbers (7 digits)', () => {
      const result = validatePhoneNumber('5921234');
      expect(result.valid).toBe(true);
      expect(result.formatted).toBe('+2975921234');
    });

    it('should validate Aruba numbers with country code', () => {
      const result = validatePhoneNumber('+2975921234');
      expect(result.valid).toBe(true);
      expect(result.formatted).toBe('+2975921234');
    });

    it('should validate Aruba numbers without + prefix', () => {
      const result = validatePhoneNumber('2975921234');
      expect(result.valid).toBe(true);
      expect(result.formatted).toBe('+2975921234');
    });

    it('should handle numbers with spaces and dashes', () => {
      const result = validatePhoneNumber('592-1234');
      expect(result.valid).toBe(true);
      expect(result.formatted).toBe('+2975921234');
    });

    it('should handle numbers with parentheses', () => {
      const result = validatePhoneNumber('(297) 592-1234');
      expect(result.valid).toBe(true);
      expect(result.formatted).toBe('+2975921234');
    });

    it('should validate international E.164 numbers', () => {
      const result = validatePhoneNumber('+14155551234');
      expect(result.valid).toBe(true);
      expect(result.formatted).toBe('+14155551234');
    });

    it('should validate Dutch numbers', () => {
      const result = validatePhoneNumber('+31612345678');
      expect(result.valid).toBe(true);
      expect(result.formatted).toBe('+31612345678');
    });

    it('should reject empty input', () => {
      const result = validatePhoneNumber('');
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Phone number is required');
    });

    it('should reject invalid characters', () => {
      const result = validatePhoneNumber('5921234abc');
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Phone number contains invalid characters');
    });

    it('should reject too short numbers', () => {
      const result = validatePhoneNumber('12345');
      expect(result.valid).toBe(false);
    });

    it('should validate Aruba mobile prefixes (5, 6, 7, 9)', () => {
      expect(validatePhoneNumber('5001234').valid).toBe(true);
      expect(validatePhoneNumber('6001234').valid).toBe(true);
      expect(validatePhoneNumber('7001234').valid).toBe(true);
      expect(validatePhoneNumber('9001234').valid).toBe(true);
    });
  });

  describe('isArubaNumber', () => {
    it('should return true for Aruba numbers', () => {
      expect(isArubaNumber('+2975921234')).toBe(true);
      expect(isArubaNumber('2975921234')).toBe(true);
    });

    it('should return false for non-Aruba numbers', () => {
      expect(isArubaNumber('+14155551234')).toBe(false);
      expect(isArubaNumber('+31612345678')).toBe(false);
    });
  });

  describe('formatForDisplay', () => {
    it('should format Aruba numbers nicely', () => {
      const display = formatForDisplay('+2975921234');
      expect(display).toBe('+297 592 1234');
    });
  });

  describe('maskPhoneNumber', () => {
    it('should mask numbers for privacy', () => {
      const masked = maskPhoneNumber('+2975921234');
      expect(masked).toContain('*');
      expect(masked).toContain('34'); // Last 2 digits visible
    });
  });
});
