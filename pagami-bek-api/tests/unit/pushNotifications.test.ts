import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock notification types and interfaces
const NotificationTypes = {
  PAYMENT_REQUEST: 'payment_request',
  PAYMENT_REMINDER: 'payment_reminder',
  PAYMENT_RECEIVED: 'payment_received',
  PAYMENT_CANCELLED: 'payment_cancelled',
  PAYMENT_EXPIRED: 'payment_expired',
  NEW_CONTACT: 'new_contact',
} as const;

type NotificationType = typeof NotificationTypes[keyof typeof NotificationTypes];

interface ExpoPushMessage {
  to: string;
  title?: string;
  body: string;
  data?: Record<string, unknown>;
  sound?: 'default' | null;
  badge?: number;
  channelId?: string;
  priority?: 'default' | 'normal' | 'high';
  ttl?: number;
}

interface NotificationPreferences {
  paymentRequests: boolean;
  paymentReminders: boolean;
  paymentReceived: boolean;
  marketing: boolean;
}

interface PushToken {
  userId: number;
  token: string;
  platform: 'ios' | 'android';
  deviceId?: string;
  active: boolean;
}

// Helper functions to test
function isValidExpoToken(token: string): boolean {
  // Expo push tokens start with ExponentPushToken[ or ExpoPushToken[
  return /^(ExponentPushToken|ExpoPushToken)\[.+\]$/.test(token);
}

function validatePushMessage(message: Partial<ExpoPushMessage>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!message.to) {
    errors.push('Missing required field: to');
  } else if (!isValidExpoToken(message.to)) {
    errors.push('Invalid Expo push token format');
  }

  if (!message.body) {
    errors.push('Missing required field: body');
  } else if (message.body.length > 4096) {
    errors.push('Body exceeds maximum length of 4096 characters');
  }

  if (message.title && message.title.length > 256) {
    errors.push('Title exceeds maximum length of 256 characters');
  }

  if (message.channelId && message.channelId.length > 255) {
    errors.push('ChannelId exceeds maximum length');
  }

  if (message.ttl !== undefined && (message.ttl < 0 || message.ttl > 2419200)) {
    errors.push('TTL must be between 0 and 2419200 seconds (28 days)');
  }

  return { valid: errors.length === 0, errors };
}

function createNotificationMessage(
  type: NotificationType,
  token: string,
  params: {
    title?: string;
    body: string;
    data?: Record<string, unknown>;
    badge?: number;
  }
): ExpoPushMessage {
  return {
    to: token,
    title: params.title,
    body: params.body,
    data: {
      type,
      ...params.data,
    },
    sound: 'default',
    priority: 'high',
    badge: params.badge,
  };
}

function shouldSendNotification(
  type: NotificationType,
  preferences: NotificationPreferences
): boolean {
  switch (type) {
    case NotificationTypes.PAYMENT_REQUEST:
      return preferences.paymentRequests;
    case NotificationTypes.PAYMENT_REMINDER:
      return preferences.paymentReminders;
    case NotificationTypes.PAYMENT_RECEIVED:
      return preferences.paymentReceived;
    case NotificationTypes.PAYMENT_CANCELLED:
    case NotificationTypes.PAYMENT_EXPIRED:
      return preferences.paymentRequests; // Falls under payment requests
    case NotificationTypes.NEW_CONTACT:
      return preferences.marketing; // Falls under marketing/promotional
    default:
      return true;
  }
}

function batchMessages(messages: ExpoPushMessage[], batchSize: number = 100): ExpoPushMessage[][] {
  const batches: ExpoPushMessage[][] = [];
  for (let i = 0; i < messages.length; i += batchSize) {
    batches.push(messages.slice(i, i + batchSize));
  }
  return batches;
}

function formatPaymentRequestNotification(
  amount: number,
  currency: string,
  requesterName: string,
  requestId: string
): { title: string; body: string; data: Record<string, unknown> } {
  const formattedAmount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
  }).format(amount);

  return {
    title: 'Payment Request',
    body: `${requesterName} requested ${formattedAmount}`,
    data: {
      requestId,
      amount,
      currency,
    },
  };
}

function formatPaymentReceivedNotification(
  amount: number,
  currency: string,
  payerName: string,
  requestId: string
): { title: string; body: string; data: Record<string, unknown> } {
  const formattedAmount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
  }).format(amount);

  return {
    title: 'Payment Received',
    body: `${payerName} paid you ${formattedAmount}`,
    data: {
      requestId,
      amount,
      currency,
    },
  };
}

function formatReminderNotification(
  amount: number,
  currency: string,
  requesterName: string,
  requestId: string,
  daysOverdue: number
): { title: string; body: string; data: Record<string, unknown> } {
  const formattedAmount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
  }).format(amount);

  return {
    title: 'Payment Reminder',
    body: daysOverdue > 0 
      ? `Reminder: ${requesterName}'s request for ${formattedAmount} is ${daysOverdue} day(s) overdue`
      : `Reminder: ${requesterName} is waiting for ${formattedAmount}`,
    data: {
      requestId,
      amount,
      currency,
      daysOverdue,
    },
  };
}

describe('Push Notifications', () => {
  describe('Expo Token Validation', () => {
    it('should validate correct ExponentPushToken format', () => {
      expect(isValidExpoToken('ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]')).toBe(true);
    });

    it('should validate correct ExpoPushToken format', () => {
      expect(isValidExpoToken('ExpoPushToken[xxxxxxxxxxxxxxxxxxxxxx]')).toBe(true);
    });

    it('should reject invalid token formats', () => {
      expect(isValidExpoToken('invalid-token')).toBe(false);
      expect(isValidExpoToken('')).toBe(false);
      expect(isValidExpoToken('ExponentPushToken')).toBe(false);
      expect(isValidExpoToken('ExponentPushToken[]')).toBe(false);
    });

    it('should reject tokens with wrong prefix', () => {
      expect(isValidExpoToken('PushToken[xxxxxx]')).toBe(false);
      expect(isValidExpoToken('FCMToken[xxxxxx]')).toBe(false);
    });
  });

  describe('Push Message Validation', () => {
    const validToken = 'ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]';

    it('should validate a complete push message', () => {
      const message: ExpoPushMessage = {
        to: validToken,
        title: 'Test Title',
        body: 'Test body message',
        data: { key: 'value' },
        sound: 'default',
        priority: 'high',
      };

      const result = validatePushMessage(message);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should validate minimal push message (to and body only)', () => {
      const message: Partial<ExpoPushMessage> = {
        to: validToken,
        body: 'Test body',
      };

      const result = validatePushMessage(message);
      expect(result.valid).toBe(true);
    });

    it('should reject message without to field', () => {
      const message: Partial<ExpoPushMessage> = {
        body: 'Test body',
      };

      const result = validatePushMessage(message);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Missing required field: to');
    });

    it('should reject message without body field', () => {
      const message: Partial<ExpoPushMessage> = {
        to: validToken,
      };

      const result = validatePushMessage(message);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Missing required field: body');
    });

    it('should reject message with invalid token', () => {
      const message: Partial<ExpoPushMessage> = {
        to: 'invalid-token',
        body: 'Test body',
      };

      const result = validatePushMessage(message);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Invalid Expo push token format');
    });

    it('should reject body exceeding max length', () => {
      const message: Partial<ExpoPushMessage> = {
        to: validToken,
        body: 'x'.repeat(5000),
      };

      const result = validatePushMessage(message);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Body exceeds maximum length of 4096 characters');
    });

    it('should reject title exceeding max length', () => {
      const message: Partial<ExpoPushMessage> = {
        to: validToken,
        title: 'x'.repeat(300),
        body: 'Test body',
      };

      const result = validatePushMessage(message);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Title exceeds maximum length of 256 characters');
    });

    it('should reject invalid TTL values', () => {
      const message: Partial<ExpoPushMessage> = {
        to: validToken,
        body: 'Test body',
        ttl: -1,
      };

      const result = validatePushMessage(message);
      expect(result.valid).toBe(false);

      const message2: Partial<ExpoPushMessage> = {
        to: validToken,
        body: 'Test body',
        ttl: 3000000, // > 28 days
      };

      const result2 = validatePushMessage(message2);
      expect(result2.valid).toBe(false);
    });
  });

  describe('Notification Message Creation', () => {
    const validToken = 'ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]';

    it('should create payment request notification', () => {
      const message = createNotificationMessage(
        NotificationTypes.PAYMENT_REQUEST,
        validToken,
        {
          title: 'Payment Request',
          body: 'John requested $50.00',
          data: { requestId: '123' },
        }
      );

      expect(message.to).toBe(validToken);
      expect(message.title).toBe('Payment Request');
      expect(message.body).toBe('John requested $50.00');
      expect(message.data?.type).toBe('payment_request');
      expect(message.data?.requestId).toBe('123');
      expect(message.sound).toBe('default');
      expect(message.priority).toBe('high');
    });

    it('should create notification without optional title', () => {
      const message = createNotificationMessage(
        NotificationTypes.PAYMENT_RECEIVED,
        validToken,
        {
          body: 'Payment received',
        }
      );

      expect(message.title).toBeUndefined();
      expect(message.body).toBe('Payment received');
    });

    it('should include badge count when provided', () => {
      const message = createNotificationMessage(
        NotificationTypes.PAYMENT_REQUEST,
        validToken,
        {
          body: 'New request',
          badge: 5,
        }
      );

      expect(message.badge).toBe(5);
    });
  });

  describe('Notification Preferences', () => {
    it('should respect payment request preference', () => {
      const prefs: NotificationPreferences = {
        paymentRequests: false,
        paymentReminders: true,
        paymentReceived: true,
        marketing: true,
      };

      expect(shouldSendNotification(NotificationTypes.PAYMENT_REQUEST, prefs)).toBe(false);
    });

    it('should respect payment reminder preference', () => {
      const prefs: NotificationPreferences = {
        paymentRequests: true,
        paymentReminders: false,
        paymentReceived: true,
        marketing: true,
      };

      expect(shouldSendNotification(NotificationTypes.PAYMENT_REMINDER, prefs)).toBe(false);
    });

    it('should respect payment received preference', () => {
      const prefs: NotificationPreferences = {
        paymentRequests: true,
        paymentReminders: true,
        paymentReceived: false,
        marketing: true,
      };

      expect(shouldSendNotification(NotificationTypes.PAYMENT_RECEIVED, prefs)).toBe(false);
    });

    it('should link cancelled/expired to payment requests preference', () => {
      const prefs: NotificationPreferences = {
        paymentRequests: false,
        paymentReminders: true,
        paymentReceived: true,
        marketing: true,
      };

      expect(shouldSendNotification(NotificationTypes.PAYMENT_CANCELLED, prefs)).toBe(false);
      expect(shouldSendNotification(NotificationTypes.PAYMENT_EXPIRED, prefs)).toBe(false);
    });

    it('should link new contact to marketing preference', () => {
      const prefs: NotificationPreferences = {
        paymentRequests: true,
        paymentReminders: true,
        paymentReceived: true,
        marketing: false,
      };

      expect(shouldSendNotification(NotificationTypes.NEW_CONTACT, prefs)).toBe(false);
    });

    it('should allow all notifications with all preferences enabled', () => {
      const prefs: NotificationPreferences = {
        paymentRequests: true,
        paymentReminders: true,
        paymentReceived: true,
        marketing: true,
      };

      Object.values(NotificationTypes).forEach((type) => {
        expect(shouldSendNotification(type as NotificationType, prefs)).toBe(true);
      });
    });
  });

  describe('Message Batching', () => {
    it('should batch messages correctly', () => {
      const messages: ExpoPushMessage[] = Array(250).fill(null).map((_, i) => ({
        to: `ExponentPushToken[token${i}]`,
        body: `Message ${i}`,
      }));

      const batches = batchMessages(messages, 100);

      expect(batches).toHaveLength(3);
      expect(batches[0]).toHaveLength(100);
      expect(batches[1]).toHaveLength(100);
      expect(batches[2]).toHaveLength(50);
    });

    it('should handle empty message array', () => {
      const batches = batchMessages([], 100);
      expect(batches).toHaveLength(0);
    });

    it('should handle messages less than batch size', () => {
      const messages: ExpoPushMessage[] = Array(50).fill(null).map((_, i) => ({
        to: `ExponentPushToken[token${i}]`,
        body: `Message ${i}`,
      }));

      const batches = batchMessages(messages, 100);

      expect(batches).toHaveLength(1);
      expect(batches[0]).toHaveLength(50);
    });

    it('should handle exact batch size', () => {
      const messages: ExpoPushMessage[] = Array(100).fill(null).map((_, i) => ({
        to: `ExponentPushToken[token${i}]`,
        body: `Message ${i}`,
      }));

      const batches = batchMessages(messages, 100);

      expect(batches).toHaveLength(1);
      expect(batches[0]).toHaveLength(100);
    });
  });

  describe('Payment Request Notification Formatting', () => {
    it('should format payment request notification correctly', () => {
      const result = formatPaymentRequestNotification(50.00, 'USD', 'John Doe', 'req123');

      expect(result.title).toBe('Payment Request');
      expect(result.body).toBe('John Doe requested $50.00');
      expect(result.data.requestId).toBe('req123');
      expect(result.data.amount).toBe(50.00);
      expect(result.data.currency).toBe('USD');
    });

    it('should format with different currencies', () => {
      const eurResult = formatPaymentRequestNotification(100.00, 'EUR', 'Jane', 'req456');
      expect(eurResult.body).toContain('€100.00');

      const gbpResult = formatPaymentRequestNotification(75.50, 'GBP', 'Bob', 'req789');
      expect(gbpResult.body).toContain('£75.50');
    });

    it('should handle decimal amounts', () => {
      const result = formatPaymentRequestNotification(99.99, 'USD', 'Test', 'req001');
      expect(result.body).toBe('Test requested $99.99');
    });
  });

  describe('Payment Received Notification Formatting', () => {
    it('should format payment received notification correctly', () => {
      const result = formatPaymentReceivedNotification(25.00, 'USD', 'Alice', 'req321');

      expect(result.title).toBe('Payment Received');
      expect(result.body).toBe('Alice paid you $25.00');
      expect(result.data.requestId).toBe('req321');
    });

    it('should handle large amounts', () => {
      const result = formatPaymentReceivedNotification(10000.00, 'USD', 'BigPayer', 'req999');
      expect(result.body).toBe('BigPayer paid you $10,000.00');
    });
  });

  describe('Reminder Notification Formatting', () => {
    it('should format reminder without overdue days', () => {
      const result = formatReminderNotification(50.00, 'USD', 'John', 'req123', 0);

      expect(result.title).toBe('Payment Reminder');
      expect(result.body).toBe('Reminder: John is waiting for $50.00');
      expect(result.data.daysOverdue).toBe(0);
    });

    it('should format reminder with overdue days', () => {
      const result = formatReminderNotification(50.00, 'USD', 'John', 'req123', 3);

      expect(result.title).toBe('Payment Reminder');
      expect(result.body).toBe("Reminder: John's request for $50.00 is 3 day(s) overdue");
      expect(result.data.daysOverdue).toBe(3);
    });

    it('should format reminder with 1 day overdue', () => {
      const result = formatReminderNotification(100.00, 'USD', 'Jane', 'req456', 1);

      expect(result.body).toBe("Reminder: Jane's request for $100.00 is 1 day(s) overdue");
    });
  });

  describe('Notification Types', () => {
    it('should have all required notification types', () => {
      expect(NotificationTypes.PAYMENT_REQUEST).toBe('payment_request');
      expect(NotificationTypes.PAYMENT_REMINDER).toBe('payment_reminder');
      expect(NotificationTypes.PAYMENT_RECEIVED).toBe('payment_received');
      expect(NotificationTypes.PAYMENT_CANCELLED).toBe('payment_cancelled');
      expect(NotificationTypes.PAYMENT_EXPIRED).toBe('payment_expired');
      expect(NotificationTypes.NEW_CONTACT).toBe('new_contact');
    });

    it('should have 6 notification types', () => {
      expect(Object.keys(NotificationTypes)).toHaveLength(6);
    });
  });

  describe('Token Platform Validation', () => {
    function isValidPlatform(platform: string): platform is 'ios' | 'android' {
      return platform === 'ios' || platform === 'android';
    }

    it('should accept ios platform', () => {
      expect(isValidPlatform('ios')).toBe(true);
    });

    it('should accept android platform', () => {
      expect(isValidPlatform('android')).toBe(true);
    });

    it('should reject invalid platforms', () => {
      expect(isValidPlatform('web')).toBe(false);
      expect(isValidPlatform('windows')).toBe(false);
      expect(isValidPlatform('')).toBe(false);
    });
  });

  describe('Token Registration', () => {
    function validateTokenRegistration(data: {
      token?: string;
      platform?: string;
      deviceId?: string;
    }): { valid: boolean; errors: string[] } {
      const errors: string[] = [];

      if (!data.token) {
        errors.push('Token is required');
      } else if (data.token.length > 500) {
        errors.push('Token exceeds maximum length');
      }

      if (!data.platform) {
        errors.push('Platform is required');
      } else if (!['ios', 'android'].includes(data.platform)) {
        errors.push('Platform must be ios or android');
      }

      if (data.deviceId && data.deviceId.length > 255) {
        errors.push('DeviceId exceeds maximum length');
      }

      return { valid: errors.length === 0, errors };
    }

    it('should validate complete token registration', () => {
      const result = validateTokenRegistration({
        token: 'ExponentPushToken[xxxxx]',
        platform: 'ios',
        deviceId: 'device-123',
      });

      expect(result.valid).toBe(true);
    });

    it('should validate registration without deviceId', () => {
      const result = validateTokenRegistration({
        token: 'ExponentPushToken[xxxxx]',
        platform: 'android',
      });

      expect(result.valid).toBe(true);
    });

    it('should reject missing token', () => {
      const result = validateTokenRegistration({
        platform: 'ios',
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Token is required');
    });

    it('should reject missing platform', () => {
      const result = validateTokenRegistration({
        token: 'ExponentPushToken[xxxxx]',
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Platform is required');
    });

    it('should reject token exceeding max length', () => {
      const result = validateTokenRegistration({
        token: 'x'.repeat(501),
        platform: 'ios',
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Token exceeds maximum length');
    });
  });

  describe('Unread Count Badge', () => {
    function calculateBadge(unreadCount: number, maxBadge: number = 99): number {
      return Math.min(unreadCount, maxBadge);
    }

    it('should return exact count for low numbers', () => {
      expect(calculateBadge(5)).toBe(5);
      expect(calculateBadge(10)).toBe(10);
      expect(calculateBadge(50)).toBe(50);
    });

    it('should cap badge at max value', () => {
      expect(calculateBadge(100)).toBe(99);
      expect(calculateBadge(999)).toBe(99);
    });

    it('should handle zero', () => {
      expect(calculateBadge(0)).toBe(0);
    });

    it('should respect custom max badge', () => {
      expect(calculateBadge(50, 10)).toBe(10);
      expect(calculateBadge(5, 10)).toBe(5);
    });
  });
});
