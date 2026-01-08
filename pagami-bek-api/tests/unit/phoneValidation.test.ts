import { describe, it, expect } from 'vitest';
import {
  validatePhoneNumber,
  isArubaNumber,
  formatForDisplay,
  maskPhoneNumber,
} from '../../src/utils/phoneValidation';

describe('Phone Validation', () => {
  describe('validatePhoneNumber', () => {
    // Valid Aruba local numbers
    it('should validate local Aruba number starting with 5', () => {
      const result = validatePhoneNumber('5921234');
      expect(result.valid).toBe(true);
      expect(result.formatted).toBe('+2975921234');
    });

    it('should validate local Aruba number starting with 6', () => {
      const result = validatePhoneNumber('6001234');
      expect(result.valid).toBe(true);
      expect(result.formatted).toBe('+2976001234');
    });

    it('should validate local Aruba number starting with 7', () => {
      const result = validatePhoneNumber('7331234');
      expect(result.valid).toBe(true);
      expect(result.formatted).toBe('+2977331234');
    });

    it('should validate local Aruba number starting with 9', () => {
      const result = validatePhoneNumber('9881234');
      expect(result.valid).toBe(true);
      expect(result.formatted).toBe('+2979881234');
    });

    // Aruba numbers with country code
    it('should validate Aruba number with +297 prefix', () => {
      const result = validatePhoneNumber('+2975921234');
      expect(result.valid).toBe(true);
      expect(result.formatted).toBe('+2975921234');
    });

    it('should validate Aruba number with 297 prefix (no +)', () => {
      const result = validatePhoneNumber('2975921234');
      expect(result.valid).toBe(true);
      expect(result.formatted).toBe('+2975921234');
    });

    // Numbers with formatting
    it('should clean and validate number with spaces', () => {
      const result = validatePhoneNumber('+297 592 1234');
      expect(result.valid).toBe(true);
      expect(result.formatted).toBe('+2975921234');
    });

    it('should clean and validate number with dashes', () => {
      const result = validatePhoneNumber('+297-592-1234');
      expect(result.valid).toBe(true);
      expect(result.formatted).toBe('+2975921234');
    });

    // International numbers
    it('should validate US number', () => {
      const result = validatePhoneNumber('+14155551234');
      expect(result.valid).toBe(true);
      expect(result.formatted).toBe('+14155551234');
    });

    it('should validate Netherlands number', () => {
      const result = validatePhoneNumber('+31612345678');
      expect(result.valid).toBe(true);
      expect(result.formatted).toBe('+31612345678');
    });

    // Invalid numbers
    it('should reject empty input', () => {
      const result = validatePhoneNumber('');
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Phone number is required');
    });

    it('should reject number with letters', () => {
      const result = validatePhoneNumber('+297ABC1234');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('invalid characters');
    });

    it('should reject Aruba number starting with invalid digit', () => {
      const result = validatePhoneNumber('1234567'); // Starts with 1, not 5,6,7,9
      expect(result.valid).toBe(false);
    });

    it('should reject too short number', () => {
      const result = validatePhoneNumber('12345');
      expect(result.valid).toBe(false);
    });
  });

  describe('isArubaNumber', () => {
    it('should return true for +297 numbers', () => {
      expect(isArubaNumber('+2975921234')).toBe(true);
    });

    it('should return true for 297 numbers without +', () => {
      expect(isArubaNumber('2975921234')).toBe(true);
    });

    it('should return false for US numbers', () => {
      expect(isArubaNumber('+14155551234')).toBe(false);
    });

    it('should return false for other country codes', () => {
      expect(isArubaNumber('+31612345678')).toBe(false);
    });
  });

  describe('formatForDisplay', () => {
    it('should format Aruba number with spaces', () => {
      expect(formatForDisplay('+2975921234')).toBe('+297 592 1234');
    });

    it('should return international numbers as-is', () => {
      expect(formatForDisplay('+14155551234')).toBe('+14155551234');
    });
  });

  describe('maskPhoneNumber', () => {
    it('should mask Aruba number showing last 2 digits', () => {
      const masked = maskPhoneNumber('+2975921234');
      expect(masked).toContain('34');
      expect(masked).toContain('*');
    });

    it('should mask international number', () => {
      const masked = maskPhoneNumber('+14155551234');
      expect(masked).toContain('34');
      expect(masked).toContain('*');
    });

    it('should handle very short numbers', () => {
      const masked = maskPhoneNumber('12');
      expect(masked).toBe('***');
    });
  });
});
