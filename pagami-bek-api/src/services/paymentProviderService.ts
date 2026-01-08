import { logger } from '../utils/logger';

// Payment provider types
export type PaymentProvider = 'mollie' | 'stripe' | 'manual';
export type PaymentMethod = 'ideal' | 'banktransfer' | 'creditcard' | 'paypal' | 'applepay' | 'googlepay';
export type PaymentStatus = 'pending' | 'processing' | 'paid' | 'failed' | 'expired' | 'cancelled' | 'refunded';

export interface PaymentConfig {
  provider: PaymentProvider;
  apiKey: string;
  webhookSecret?: string;
  testMode: boolean;
}

export interface CreatePaymentParams {
  amount: number;
  currency: string;
  description: string;
  method?: PaymentMethod;
  redirectUrl: string;
  webhookUrl: string;
  metadata?: Record<string, string>;
}

export interface PaymentResult {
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

export interface RefundParams {
  paymentId: string;
  amount?: number; // Partial refund if provided
  reason?: string;
}

export interface RefundResult {
  id: string;
  paymentId: string;
  status: 'pending' | 'processing' | 'refunded' | 'failed';
  amount: number;
  currency: string;
}

// Mollie API types
interface MolliePayment {
  id: string;
  status: string;
  amount: { value: string; currency: string };
  description: string;
  redirectUrl: string;
  webhookUrl: string;
  method?: string;
  metadata?: Record<string, string>;
  _links: {
    checkout?: { href: string };
    self: { href: string };
  };
  expiresAt?: string;
  paidAt?: string;
}

interface MollieRefund {
  id: string;
  status: string;
  amount: { value: string; currency: string };
  paymentId: string;
}

// Stripe API types
interface StripePaymentIntent {
  id: string;
  status: string;
  amount: number;
  currency: string;
  client_secret: string;
  metadata?: Record<string, string>;
}

const MOLLIE_API_URL = 'https://api.mollie.com/v2';
const STRIPE_API_URL = 'https://api.stripe.com/v1';

class PaymentProviderService {
  private config: PaymentConfig | null = null;

  configure(config: PaymentConfig) {
    this.config = config;
    logger.info(`Payment provider configured: ${config.provider} (test: ${config.testMode})`);
  }

  getConfig(): PaymentConfig | null {
    return this.config;
  }

  /**
   * Create a payment with the configured provider
   */
  async createPayment(params: CreatePaymentParams): Promise<PaymentResult> {
    if (!this.config) {
      throw new Error('Payment provider not configured');
    }

    switch (this.config.provider) {
      case 'mollie':
        return this.createMolliePayment(params);
      case 'stripe':
        return this.createStripePayment(params);
      case 'manual':
        return this.createManualPayment(params);
      default:
        throw new Error(`Unsupported payment provider: ${this.config.provider}`);
    }
  }

  /**
   * Get payment status
   */
  async getPayment(paymentId: string): Promise<PaymentResult> {
    if (!this.config) {
      throw new Error('Payment provider not configured');
    }

    switch (this.config.provider) {
      case 'mollie':
        return this.getMolliePayment(paymentId);
      case 'stripe':
        return this.getStripePayment(paymentId);
      case 'manual':
        return this.getManualPayment(paymentId);
      default:
        throw new Error(`Unsupported payment provider: ${this.config.provider}`);
    }
  }

  /**
   * Process refund
   */
  async createRefund(params: RefundParams): Promise<RefundResult> {
    if (!this.config) {
      throw new Error('Payment provider not configured');
    }

    switch (this.config.provider) {
      case 'mollie':
        return this.createMollieRefund(params);
      case 'stripe':
        return this.createStripeRefund(params);
      default:
        throw new Error(`Refunds not supported for provider: ${this.config.provider}`);
    }
  }

  /**
   * Get available payment methods
   */
  async getAvailableMethods(currency: string, amount: number): Promise<PaymentMethod[]> {
    if (!this.config) {
      throw new Error('Payment provider not configured');
    }

    switch (this.config.provider) {
      case 'mollie':
        return this.getMollieMethods(currency, amount);
      case 'stripe':
        return this.getStripeMethods(currency);
      case 'manual':
        return ['banktransfer'];
      default:
        return [];
    }
  }

  /**
   * Verify webhook signature
   */
  verifyWebhookSignature(payload: string, signature: string): boolean {
    if (!this.config?.webhookSecret) {
      return false;
    }

    // Implementation depends on provider
    switch (this.config.provider) {
      case 'mollie':
        // Mollie uses IP whitelisting, no signature verification needed
        return true;
      case 'stripe':
        return this.verifyStripeSignature(payload, signature);
      default:
        return false;
    }
  }

  // ============ Mollie Implementation ============

  private async createMolliePayment(params: CreatePaymentParams): Promise<PaymentResult> {
    const response = await fetch(`${MOLLIE_API_URL}/payments`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config!.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: {
          value: params.amount.toFixed(2),
          currency: params.currency,
        },
        description: params.description,
        redirectUrl: params.redirectUrl,
        webhookUrl: params.webhookUrl,
        method: params.method,
        metadata: params.metadata,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Mollie error: ${error.detail || error.title}`);
    }

    const payment: MolliePayment = await response.json();

    return {
      id: payment.id,
      provider: 'mollie',
      status: this.mapMollieStatus(payment.status),
      amount: parseFloat(payment.amount.value),
      currency: payment.amount.currency,
      checkoutUrl: payment._links.checkout?.href,
      expiresAt: payment.expiresAt ? new Date(payment.expiresAt) : undefined,
      paidAt: payment.paidAt ? new Date(payment.paidAt) : undefined,
      metadata: payment.metadata,
    };
  }

  private async getMolliePayment(paymentId: string): Promise<PaymentResult> {
    const response = await fetch(`${MOLLIE_API_URL}/payments/${paymentId}`, {
      headers: {
        'Authorization': `Bearer ${this.config!.apiKey}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to get Mollie payment: ${paymentId}`);
    }

    const payment: MolliePayment = await response.json();

    return {
      id: payment.id,
      provider: 'mollie',
      status: this.mapMollieStatus(payment.status),
      amount: parseFloat(payment.amount.value),
      currency: payment.amount.currency,
      paidAt: payment.paidAt ? new Date(payment.paidAt) : undefined,
      metadata: payment.metadata,
    };
  }

  private async createMollieRefund(params: RefundParams): Promise<RefundResult> {
    const body: Record<string, unknown> = {};
    if (params.amount) {
      // Get original payment to get currency
      const payment = await this.getMolliePayment(params.paymentId);
      body.amount = {
        value: params.amount.toFixed(2),
        currency: payment.currency,
      };
    }
    if (params.reason) {
      body.description = params.reason;
    }

    const response = await fetch(`${MOLLIE_API_URL}/payments/${params.paymentId}/refunds`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config!.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Mollie refund error: ${error.detail || error.title}`);
    }

    const refund: MollieRefund = await response.json();

    return {
      id: refund.id,
      paymentId: refund.paymentId,
      status: refund.status === 'refunded' ? 'refunded' : 'pending',
      amount: parseFloat(refund.amount.value),
      currency: refund.amount.currency,
    };
  }

  private async getMollieMethods(currency: string, amount: number): Promise<PaymentMethod[]> {
    const response = await fetch(
      `${MOLLIE_API_URL}/methods?amount[value]=${amount.toFixed(2)}&amount[currency]=${currency}`,
      {
        headers: {
          'Authorization': `Bearer ${this.config!.apiKey}`,
        },
      }
    );

    if (!response.ok) {
      return ['ideal', 'banktransfer']; // Fallback
    }

    const data = await response.json();
    const methodMap: Record<string, PaymentMethod> = {
      ideal: 'ideal',
      banktransfer: 'banktransfer',
      creditcard: 'creditcard',
      paypal: 'paypal',
      applepay: 'applepay',
    };

    return data._embedded?.methods
      ?.map((m: { id: string }) => methodMap[m.id])
      .filter(Boolean) || ['ideal', 'banktransfer'];
  }

  private mapMollieStatus(status: string): PaymentStatus {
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

  // ============ Stripe Implementation ============

  private async createStripePayment(params: CreatePaymentParams): Promise<PaymentResult> {
    const body = new URLSearchParams({
      amount: Math.round(params.amount * 100).toString(), // Stripe uses cents
      currency: params.currency.toLowerCase(),
      description: params.description,
      'automatic_payment_methods[enabled]': 'true',
    });

    if (params.metadata) {
      Object.entries(params.metadata).forEach(([key, value]) => {
        body.append(`metadata[${key}]`, value);
      });
    }

    const response = await fetch(`${STRIPE_API_URL}/payment_intents`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config!.apiKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Stripe error: ${error.error?.message}`);
    }

    const intent: StripePaymentIntent = await response.json();

    return {
      id: intent.id,
      provider: 'stripe',
      status: this.mapStripeStatus(intent.status),
      amount: intent.amount / 100,
      currency: intent.currency.toUpperCase(),
      metadata: intent.metadata,
    };
  }

  private async getStripePayment(paymentId: string): Promise<PaymentResult> {
    const response = await fetch(`${STRIPE_API_URL}/payment_intents/${paymentId}`, {
      headers: {
        'Authorization': `Bearer ${this.config!.apiKey}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to get Stripe payment: ${paymentId}`);
    }

    const intent: StripePaymentIntent = await response.json();

    return {
      id: intent.id,
      provider: 'stripe',
      status: this.mapStripeStatus(intent.status),
      amount: intent.amount / 100,
      currency: intent.currency.toUpperCase(),
      metadata: intent.metadata,
    };
  }

  private async createStripeRefund(params: RefundParams): Promise<RefundResult> {
    const body = new URLSearchParams({
      payment_intent: params.paymentId,
    });

    if (params.amount) {
      body.append('amount', Math.round(params.amount * 100).toString());
    }
    if (params.reason) {
      body.append('reason', 'requested_by_customer');
    }

    const response = await fetch(`${STRIPE_API_URL}/refunds`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config!.apiKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Stripe refund error: ${error.error?.message}`);
    }

    const refund = await response.json();

    return {
      id: refund.id,
      paymentId: params.paymentId,
      status: refund.status === 'succeeded' ? 'refunded' : 'pending',
      amount: refund.amount / 100,
      currency: refund.currency.toUpperCase(),
    };
  }

  private getStripeMethods(currency: string): PaymentMethod[] {
    // Stripe supports different methods based on currency/region
    const methods: PaymentMethod[] = ['creditcard'];
    
    if (['EUR', 'USD', 'GBP'].includes(currency)) {
      methods.push('paypal', 'applepay', 'googlepay');
    }
    if (currency === 'EUR') {
      methods.push('ideal', 'banktransfer');
    }
    
    return methods;
  }

  private mapStripeStatus(status: string): PaymentStatus {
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

  private verifyStripeSignature(payload: string, signature: string): boolean {
    // Simplified - in production use stripe.webhooks.constructEvent
    const crypto = require('crypto');
    const elements = signature.split(',');
    const timestamp = elements.find((e: string) => e.startsWith('t='))?.slice(2);
    const sig = elements.find((e: string) => e.startsWith('v1='))?.slice(3);
    
    if (!timestamp || !sig) return false;

    const signedPayload = `${timestamp}.${payload}`;
    const expectedSig = crypto
      .createHmac('sha256', this.config!.webhookSecret)
      .update(signedPayload)
      .digest('hex');

    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig));
  }

  // ============ Manual Payment (Bank Transfer) ============

  private async createManualPayment(params: CreatePaymentParams): Promise<PaymentResult> {
    // For manual payments, we just create a pending payment record
    // User will mark it as paid manually after receiving bank transfer
    const id = `manual_${Date.now()}_${Math.random().toString(36).slice(2)}`;

    return {
      id,
      provider: 'manual',
      status: 'pending',
      amount: params.amount,
      currency: params.currency,
      metadata: params.metadata,
    };
  }

  private async getManualPayment(paymentId: string): Promise<PaymentResult> {
    // Manual payments don't have external status - managed in our DB
    return {
      id: paymentId,
      provider: 'manual',
      status: 'pending',
      amount: 0,
      currency: 'EUR',
    };
  }
}

export const paymentProviderService = new PaymentProviderService();
