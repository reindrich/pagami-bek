import { describe, it, expect, vi, beforeEach } from 'vitest';

// Types
type PaymentProvider = 'mollie' | 'stripe' | 'manual';
type PaymentMethod = 'ideal' | 'banktransfer' | 'creditcard' | 'paypal' | 'applepay' | 'googlepay';
type PaymentStatus = 'pending' | 'processing' | 'paid' | 'failed' | 'expired' | 'cancelled' | 'refunded';

interface PaymentConfig {
  provider: PaymentProvider;
  apiKey: string;
  webhookSecret?: string;
  testMode: boolean;
}

interface CreatePaymentParams {
  amount: number;
  currency: string;
  description: string;
  method?: PaymentMethod;
  redirectUrl: string;
  webhookUrl: string;
  metadata?: Record<string, string>;
}

interface PaymentResult {
  id: string;
  provider: PaymentProvider;
  status: PaymentStatus;
  amount: number;
  currency: string;
  checkoutUrl?: string;
  expiresAt?: Date;
  paidAt?: Date;
  metadata?: Record<string, string>;
}

// Helper functions for testing
function validatePaymentConfig(config: Partial<PaymentConfig>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!config.provider) {
    errors.push('Provider is required');
  } else if (!['mollie', 'stripe', 'manual'].includes(config.provider)) {
    errors.push('Invalid provider');
  }

  if (!config.apiKey) {
    errors.push('API key is required');
  } else if (config.apiKey.length < 10) {
    errors.push('API key too short');
  }

  if (config.testMode === undefined) {
    errors.push('Test mode must be specified');
  }

  return { valid: errors.length === 0, errors };
}

function validateCreatePaymentParams(params: Partial<CreatePaymentParams>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!params.amount || params.amount <= 0) {
    errors.push('Amount must be greater than 0');
  }

  if (!params.currency) {
    errors.push('Currency is required');
  } else if (!/^[A-Z]{3}$/.test(params.currency)) {
    errors.push('Currency must be 3-letter ISO code');
  }

  if (!params.description) {
    errors.push('Description is required');
  } else if (params.description.length > 255) {
    errors.push('Description too long');
  }

  if (!params.redirectUrl) {
    errors.push('Redirect URL is required');
  } else if (!isValidUrl(params.redirectUrl)) {
    errors.push('Invalid redirect URL');
  }

  if (!params.webhookUrl) {
    errors.push('Webhook URL is required');
  } else if (!isValidUrl(params.webhookUrl)) {
    errors.push('Invalid webhook URL');
  }

  if (params.method && !isValidPaymentMethod(params.method)) {
    errors.push('Invalid payment method');
  }

  return { valid: errors.length === 0, errors };
}

function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

function isValidPaymentMethod(method: string): method is PaymentMethod {
  return ['ideal', 'banktransfer', 'creditcard', 'paypal', 'applepay', 'googlepay'].includes(method);
}

function mapMollieStatus(status: string): PaymentStatus {
  const statusMap: Record<string, PaymentStatus> = {
    open: 'pending',
    pending: 'processing',
    paid: 'paid',
    failed: 'failed',
    expired: 'expired',
    canceled: 'cancelled',
    refunded: 'refunded',
  };
  return statusMap[status] || 'pending';
}

function mapStripeStatus(status: string): PaymentStatus {
  const statusMap: Record<string, PaymentStatus> = {
    requires_payment_method: 'pending',
    requires_confirmation: 'pending',
    requires_action: 'processing',
    processing: 'processing',
    succeeded: 'paid',
    canceled: 'cancelled',
  };
  return statusMap[status] || 'pending';
}

function formatAmountForMollie(amount: number): string {
  return amount.toFixed(2);
}

function formatAmountForStripe(amount: number): number {
  return Math.round(amount * 100); // Stripe uses cents
}

function parseStripeAmount(cents: number): number {
  return cents / 100;
}

function getAvailableMethodsForCurrency(currency: string, provider: PaymentProvider): PaymentMethod[] {
  if (provider === 'mollie') {
    if (currency === 'EUR') {
      return ['ideal', 'banktransfer', 'creditcard', 'paypal'];
    }
    return ['creditcard', 'paypal'];
  }

  if (provider === 'stripe') {
    const methods: PaymentMethod[] = ['creditcard'];
    if (['EUR', 'USD', 'GBP'].includes(currency)) {
      methods.push('paypal', 'applepay', 'googlepay');
    }
    if (currency === 'EUR') {
      methods.push('ideal', 'banktransfer');
    }
    return methods;
  }

  if (provider === 'manual') {
    return ['banktransfer'];
  }

  return [];
}

function getMethodDisplayName(method: PaymentMethod): string {
  const names: Record<PaymentMethod, string> = {
    ideal: 'iDEAL',
    banktransfer: 'Bank Transfer',
    creditcard: 'Credit Card',
    paypal: 'PayPal',
    applepay: 'Apple Pay',
    googlepay: 'Google Pay',
  };
  return names[method];
}

function calculateRefundAmount(
  originalAmount: number,
  partialAmount?: number
): { amount: number; isPartial: boolean } {
  if (partialAmount !== undefined) {
    if (partialAmount <= 0 || partialAmount > originalAmount) {
      throw new Error('Invalid refund amount');
    }
    return { amount: partialAmount, isPartial: true };
  }
  return { amount: originalAmount, isPartial: false };
}

function generateManualPaymentId(): string {
  return `manual_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function isTestApiKey(apiKey: string, provider: PaymentProvider): boolean {
  if (provider === 'mollie') {
    return apiKey.startsWith('test_');
  }
  if (provider === 'stripe') {
    return apiKey.startsWith('sk_test_') || apiKey.startsWith('pk_test_');
  }
  return false;
}

describe('Payment Integration', () => {
  describe('Payment Configuration', () => {
    it('should validate complete config', () => {
      const config: PaymentConfig = {
        provider: 'mollie',
        apiKey: 'test_xxxxxxxxxxxxxx',
        testMode: true,
      };

      const result = validatePaymentConfig(config);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject missing provider', () => {
      const config = {
        apiKey: 'test_xxxxxxxxxxxxxx',
        testMode: true,
      };

      const result = validatePaymentConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Provider is required');
    });

    it('should reject invalid provider', () => {
      const config = {
        provider: 'paypal' as PaymentProvider,
        apiKey: 'test_xxxxxxxxxxxxxx',
        testMode: true,
      };

      const result = validatePaymentConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Invalid provider');
    });

    it('should reject missing API key', () => {
      const config = {
        provider: 'stripe' as PaymentProvider,
        testMode: false,
      };

      const result = validatePaymentConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('API key is required');
    });

    it('should reject short API key', () => {
      const config = {
        provider: 'mollie' as PaymentProvider,
        apiKey: 'short',
        testMode: true,
      };

      const result = validatePaymentConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('API key too short');
    });

    it('should require testMode to be specified', () => {
      const config = {
        provider: 'mollie' as PaymentProvider,
        apiKey: 'test_xxxxxxxxxxxxxx',
      };

      const result = validatePaymentConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Test mode must be specified');
    });
  });

  describe('Create Payment Params Validation', () => {
    it('should validate complete params', () => {
      const params: CreatePaymentParams = {
        amount: 50.00,
        currency: 'EUR',
        description: 'Test payment',
        redirectUrl: 'https://example.com/success',
        webhookUrl: 'https://api.example.com/webhook',
      };

      const result = validateCreatePaymentParams(params);
      expect(result.valid).toBe(true);
    });

    it('should reject zero amount', () => {
      const params = {
        amount: 0,
        currency: 'EUR',
        description: 'Test',
        redirectUrl: 'https://example.com',
        webhookUrl: 'https://api.example.com',
      };

      const result = validateCreatePaymentParams(params);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Amount must be greater than 0');
    });

    it('should reject negative amount', () => {
      const params = {
        amount: -10,
        currency: 'EUR',
        description: 'Test',
        redirectUrl: 'https://example.com',
        webhookUrl: 'https://api.example.com',
      };

      const result = validateCreatePaymentParams(params);
      expect(result.valid).toBe(false);
    });

    it('should reject invalid currency format', () => {
      const params = {
        amount: 50,
        currency: 'Euro',
        description: 'Test',
        redirectUrl: 'https://example.com',
        webhookUrl: 'https://api.example.com',
      };

      const result = validateCreatePaymentParams(params);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Currency must be 3-letter ISO code');
    });

    it('should reject description too long', () => {
      const params = {
        amount: 50,
        currency: 'EUR',
        description: 'x'.repeat(300),
        redirectUrl: 'https://example.com',
        webhookUrl: 'https://api.example.com',
      };

      const result = validateCreatePaymentParams(params);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Description too long');
    });

    it('should reject invalid redirect URL', () => {
      const params = {
        amount: 50,
        currency: 'EUR',
        description: 'Test',
        redirectUrl: 'not-a-url',
        webhookUrl: 'https://api.example.com',
      };

      const result = validateCreatePaymentParams(params);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Invalid redirect URL');
    });

    it('should accept valid payment method', () => {
      const params: CreatePaymentParams = {
        amount: 50,
        currency: 'EUR',
        description: 'Test',
        method: 'ideal',
        redirectUrl: 'https://example.com',
        webhookUrl: 'https://api.example.com',
      };

      const result = validateCreatePaymentParams(params);
      expect(result.valid).toBe(true);
    });

    it('should reject invalid payment method', () => {
      const params = {
        amount: 50,
        currency: 'EUR',
        description: 'Test',
        method: 'bitcoin' as PaymentMethod,
        redirectUrl: 'https://example.com',
        webhookUrl: 'https://api.example.com',
      };

      const result = validateCreatePaymentParams(params);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Invalid payment method');
    });
  });

  describe('Mollie Status Mapping', () => {
    it('should map open to pending', () => {
      expect(mapMollieStatus('open')).toBe('pending');
    });

    it('should map pending to processing', () => {
      expect(mapMollieStatus('pending')).toBe('processing');
    });

    it('should map paid to paid', () => {
      expect(mapMollieStatus('paid')).toBe('paid');
    });

    it('should map failed to failed', () => {
      expect(mapMollieStatus('failed')).toBe('failed');
    });

    it('should map expired to expired', () => {
      expect(mapMollieStatus('expired')).toBe('expired');
    });

    it('should map canceled to cancelled', () => {
      expect(mapMollieStatus('canceled')).toBe('cancelled');
    });

    it('should map refunded to refunded', () => {
      expect(mapMollieStatus('refunded')).toBe('refunded');
    });

    it('should default unknown status to pending', () => {
      expect(mapMollieStatus('unknown')).toBe('pending');
    });
  });

  describe('Stripe Status Mapping', () => {
    it('should map requires_payment_method to pending', () => {
      expect(mapStripeStatus('requires_payment_method')).toBe('pending');
    });

    it('should map requires_action to processing', () => {
      expect(mapStripeStatus('requires_action')).toBe('processing');
    });

    it('should map processing to processing', () => {
      expect(mapStripeStatus('processing')).toBe('processing');
    });

    it('should map succeeded to paid', () => {
      expect(mapStripeStatus('succeeded')).toBe('paid');
    });

    it('should map canceled to cancelled', () => {
      expect(mapStripeStatus('canceled')).toBe('cancelled');
    });

    it('should default unknown status to pending', () => {
      expect(mapStripeStatus('unknown')).toBe('pending');
    });
  });

  describe('Amount Formatting', () => {
    it('should format amount for Mollie (2 decimals)', () => {
      expect(formatAmountForMollie(50)).toBe('50.00');
      expect(formatAmountForMollie(99.9)).toBe('99.90');
      expect(formatAmountForMollie(123.456)).toBe('123.46');
    });

    it('should format amount for Stripe (cents)', () => {
      expect(formatAmountForStripe(50)).toBe(5000);
      expect(formatAmountForStripe(99.99)).toBe(9999);
      expect(formatAmountForStripe(0.01)).toBe(1);
    });

    it('should parse Stripe amount back to decimal', () => {
      expect(parseStripeAmount(5000)).toBe(50);
      expect(parseStripeAmount(9999)).toBe(99.99);
      expect(parseStripeAmount(1)).toBe(0.01);
    });
  });

  describe('Available Payment Methods', () => {
    it('should return iDEAL for EUR with Mollie', () => {
      const methods = getAvailableMethodsForCurrency('EUR', 'mollie');
      expect(methods).toContain('ideal');
    });

    it('should not return iDEAL for USD with Mollie', () => {
      const methods = getAvailableMethodsForCurrency('USD', 'mollie');
      expect(methods).not.toContain('ideal');
    });

    it('should return creditcard for all currencies with Stripe', () => {
      expect(getAvailableMethodsForCurrency('EUR', 'stripe')).toContain('creditcard');
      expect(getAvailableMethodsForCurrency('USD', 'stripe')).toContain('creditcard');
      expect(getAvailableMethodsForCurrency('GBP', 'stripe')).toContain('creditcard');
    });

    it('should return only banktransfer for manual provider', () => {
      const methods = getAvailableMethodsForCurrency('EUR', 'manual');
      expect(methods).toEqual(['banktransfer']);
    });

    it('should return Apple Pay and Google Pay for supported currencies with Stripe', () => {
      const eurMethods = getAvailableMethodsForCurrency('EUR', 'stripe');
      expect(eurMethods).toContain('applepay');
      expect(eurMethods).toContain('googlepay');
    });
  });

  describe('Payment Method Display Names', () => {
    it('should return correct display name for iDEAL', () => {
      expect(getMethodDisplayName('ideal')).toBe('iDEAL');
    });

    it('should return correct display name for bank transfer', () => {
      expect(getMethodDisplayName('banktransfer')).toBe('Bank Transfer');
    });

    it('should return correct display name for credit card', () => {
      expect(getMethodDisplayName('creditcard')).toBe('Credit Card');
    });

    it('should return correct display name for PayPal', () => {
      expect(getMethodDisplayName('paypal')).toBe('PayPal');
    });

    it('should return correct display name for Apple Pay', () => {
      expect(getMethodDisplayName('applepay')).toBe('Apple Pay');
    });

    it('should return correct display name for Google Pay', () => {
      expect(getMethodDisplayName('googlepay')).toBe('Google Pay');
    });
  });

  describe('Refund Calculation', () => {
    it('should calculate full refund when no partial amount', () => {
      const result = calculateRefundAmount(100);
      expect(result.amount).toBe(100);
      expect(result.isPartial).toBe(false);
    });

    it('should calculate partial refund', () => {
      const result = calculateRefundAmount(100, 50);
      expect(result.amount).toBe(50);
      expect(result.isPartial).toBe(true);
    });

    it('should throw for zero partial amount', () => {
      expect(() => calculateRefundAmount(100, 0)).toThrow('Invalid refund amount');
    });

    it('should throw for negative partial amount', () => {
      expect(() => calculateRefundAmount(100, -10)).toThrow('Invalid refund amount');
    });

    it('should throw for partial amount exceeding original', () => {
      expect(() => calculateRefundAmount(100, 150)).toThrow('Invalid refund amount');
    });
  });

  describe('Manual Payment ID Generation', () => {
    it('should generate unique IDs', () => {
      const id1 = generateManualPaymentId();
      const id2 = generateManualPaymentId();
      expect(id1).not.toBe(id2);
    });

    it('should start with manual_ prefix', () => {
      const id = generateManualPaymentId();
      expect(id.startsWith('manual_')).toBe(true);
    });

    it('should contain timestamp', () => {
      const before = Date.now();
      const id = generateManualPaymentId();
      const after = Date.now();
      
      const parts = id.split('_');
      const timestamp = parseInt(parts[1]);
      
      expect(timestamp).toBeGreaterThanOrEqual(before);
      expect(timestamp).toBeLessThanOrEqual(after);
    });
  });

  describe('Test API Key Detection', () => {
    it('should detect Mollie test key', () => {
      expect(isTestApiKey('test_xxxxxxxxxxxxxx', 'mollie')).toBe(true);
      expect(isTestApiKey('live_xxxxxxxxxxxxxx', 'mollie')).toBe(false);
    });

    it('should detect Stripe test secret key', () => {
      expect(isTestApiKey('sk_test_xxxxxxxxxxxxxx', 'stripe')).toBe(true);
      expect(isTestApiKey('sk_live_xxxxxxxxxxxxxx', 'stripe')).toBe(false);
    });

    it('should detect Stripe test publishable key', () => {
      expect(isTestApiKey('pk_test_xxxxxxxxxxxxxx', 'stripe')).toBe(true);
      expect(isTestApiKey('pk_live_xxxxxxxxxxxxxx', 'stripe')).toBe(false);
    });

    it('should return false for manual provider', () => {
      expect(isTestApiKey('any_key', 'manual')).toBe(false);
    });
  });

  describe('URL Validation', () => {
    it('should accept valid HTTPS URLs', () => {
      expect(isValidUrl('https://example.com')).toBe(true);
      expect(isValidUrl('https://api.example.com/webhook')).toBe(true);
    });

    it('should accept valid HTTP URLs', () => {
      expect(isValidUrl('http://localhost:3000')).toBe(true);
    });

    it('should reject invalid URLs', () => {
      expect(isValidUrl('not-a-url')).toBe(false);
      expect(isValidUrl('example.com')).toBe(false);
      expect(isValidUrl('')).toBe(false);
    });
  });

  describe('Payment Method Validation', () => {
    it('should accept all valid payment methods', () => {
      const validMethods: PaymentMethod[] = ['ideal', 'banktransfer', 'creditcard', 'paypal', 'applepay', 'googlepay'];
      validMethods.forEach((method) => {
        expect(isValidPaymentMethod(method)).toBe(true);
      });
    });

    it('should reject invalid payment methods', () => {
      expect(isValidPaymentMethod('bitcoin')).toBe(false);
      expect(isValidPaymentMethod('cash')).toBe(false);
      expect(isValidPaymentMethod('')).toBe(false);
    });
  });
});
