import { notificationRepository } from '../repositories/notificationRepository';
import { logger } from '../utils/logger';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

export interface ExpoPushMessage {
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

export interface ExpoPushTicket {
  status: 'ok' | 'error';
  id?: string;
  message?: string;
  details?: {
    error?: 'DeviceNotRegistered' | 'MessageTooBig' | 'MessageRateExceeded' | 'InvalidCredentials';
  };
}

export interface ExpoPushReceipt {
  status: 'ok' | 'error';
  message?: string;
  details?: {
    error?: string;
  };
}

export const NotificationTypes = {
  PAYMENT_REQUEST: 'payment_request',
  PAYMENT_REMINDER: 'payment_reminder',
  PAYMENT_RECEIVED: 'payment_received',
  PAYMENT_CANCELLED: 'payment_cancelled',
  PAYMENT_EXPIRED: 'payment_expired',
  NEW_CONTACT: 'new_contact',
} as const;

export type NotificationType = typeof NotificationTypes[keyof typeof NotificationTypes];

class PushNotificationService {
  /**
   * Send push notifications to Expo push service
   */
  async sendPushNotifications(messages: ExpoPushMessage[]): Promise<ExpoPushTicket[]> {
    if (messages.length === 0) return [];

    try {
      // Expo recommends sending in batches of 100
      const batches: ExpoPushMessage[][] = [];
      for (let i = 0; i < messages.length; i += 100) {
        batches.push(messages.slice(i, i + 100));
      }

      const tickets: ExpoPushTicket[] = [];

      for (const batch of batches) {
        const response = await fetch(EXPO_PUSH_URL, {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Accept-Encoding': 'gzip, deflate',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(batch),
        });

        const result = await response.json();
        
        if (result.data) {
          tickets.push(...result.data);
        }
      }

      // Handle invalid tokens
      for (let i = 0; i < tickets.length; i++) {
        const ticket = tickets[i];
        if (ticket.status === 'error' && ticket.details?.error === 'DeviceNotRegistered') {
          // Deactivate the invalid token
          const token = messages[i]?.to;
          if (token) {
            await notificationRepository.deactivateToken(token);
            logger.info(`Deactivated invalid push token: ${token.substring(0, 20)}...`);
          }
        }
      }

      return tickets;
    } catch (error) {
      logger.error('Failed to send push notifications:', error);
      throw error;
    }
  }

  /**
   * Send notification to a specific user
   */
  async sendToUser(
    userId: number,
    type: NotificationType,
    title: string,
    body: string,
    data?: Record<string, unknown>
  ): Promise<void> {
    try {
      // Check user preferences
      const prefs = await notificationRepository.getPreferences(userId);
      if (prefs && !this.shouldSendByType(prefs, type)) {
        logger.debug(`User ${userId} has disabled ${type} notifications`);
        return;
      }

      // Get user's push tokens
      const tokens = await notificationRepository.getActiveTokensForUser(userId);
      if (tokens.length === 0) {
        logger.debug(`No push tokens for user ${userId}`);
        return;
      }

      // Create notification record
      const notification = await notificationRepository.createNotification({
        userId,
        type,
        title,
        body,
        data: { ...data, notificationId: undefined }, // Will update after insert
      });

      // Update data with notification ID
      const notificationData = {
        ...data,
        type,
        notificationId: notification.id.toString(),
      };

      // Send push notifications
      const messages: ExpoPushMessage[] = tokens.map((t) => ({
        to: t.token,
        title,
        body,
        data: notificationData,
        sound: 'default',
        channelId: type.includes('payment') ? 'payments' : 'default',
        priority: 'high',
      }));

      await this.sendPushNotifications(messages);
      logger.info(`Sent ${type} notification to user ${userId}`);
    } catch (error) {
      logger.error(`Failed to send notification to user ${userId}:`, error);
    }
  }

  /**
   * Send notification to multiple users
   */
  async sendToUsers(
    userIds: number[],
    type: NotificationType,
    title: string,
    body: string,
    data?: Record<string, unknown>
  ): Promise<void> {
    // Send to each user individually to respect preferences
    await Promise.all(
      userIds.map((userId) => this.sendToUser(userId, type, title, body, data))
    );
  }

  /**
   * Send payment request notification
   */
  async sendPaymentRequest(
    recipientUserId: number,
    senderName: string,
    amount: string,
    currency: string,
    description: string | null,
    requestId: number,
    shareCode: string
  ): Promise<void> {
    const title = `${senderName} requested ${currency} ${amount}`;
    const body = description || 'Tap to view and pay';

    await this.sendToUser(
      recipientUserId,
      NotificationTypes.PAYMENT_REQUEST,
      title,
      body,
      { requestId: requestId.toString(), shareCode }
    );
  }

  /**
   * Send payment reminder notification
   */
  async sendPaymentReminder(
    recipientUserId: number,
    senderName: string,
    amount: string,
    currency: string,
    requestId: number,
    shareCode: string
  ): Promise<void> {
    const title = `Reminder: ${senderName} is waiting for ${currency} ${amount}`;
    const body = 'Tap to complete your payment';

    await this.sendToUser(
      recipientUserId,
      NotificationTypes.PAYMENT_REMINDER,
      title,
      body,
      { requestId: requestId.toString(), shareCode }
    );
  }

  /**
   * Send payment received notification
   */
  async sendPaymentReceived(
    creatorUserId: number,
    payerName: string,
    amount: string,
    currency: string,
    requestId: number
  ): Promise<void> {
    const title = `${payerName} paid ${currency} ${amount}`;
    const body = 'Payment received!';

    await this.sendToUser(
      creatorUserId,
      NotificationTypes.PAYMENT_RECEIVED,
      title,
      body,
      { requestId: requestId.toString() }
    );
  }

  /**
   * Send payment cancelled notification
   */
  async sendPaymentCancelled(
    recipientUserIds: number[],
    senderName: string,
    amount: string,
    currency: string,
    requestId: number
  ): Promise<void> {
    const title = 'Payment request cancelled';
    const body = `${senderName} cancelled the ${currency} ${amount} request`;

    await this.sendToUsers(
      recipientUserIds,
      NotificationTypes.PAYMENT_CANCELLED,
      title,
      body,
      { requestId: requestId.toString() }
    );
  }

  /**
   * Schedule a payment reminder
   */
  async schedulePaymentReminder(
    recipientUserId: number,
    senderName: string,
    amount: string,
    currency: string,
    requestId: number,
    shareCode: string,
    scheduledFor: Date
  ): Promise<void> {
    await notificationRepository.scheduleNotification({
      userId: recipientUserId,
      requestId,
      type: NotificationTypes.PAYMENT_REMINDER,
      title: `Reminder: ${senderName} is waiting for ${currency} ${amount}`,
      body: 'Tap to complete your payment',
      data: { requestId: requestId.toString(), shareCode },
      scheduledFor,
    });
  }

  /**
   * Cancel scheduled notifications for a request
   */
  async cancelScheduledReminders(requestId: number): Promise<void> {
    await notificationRepository.cancelScheduledNotificationsForRequest(requestId);
  }

  /**
   * Process pending scheduled notifications (call from cron job)
   */
  async processScheduledNotifications(): Promise<number> {
    const pending = await notificationRepository.getPendingScheduledNotifications();
    let processed = 0;

    for (const scheduled of pending) {
      try {
        await this.sendToUser(
          scheduled.user_id,
          scheduled.type as NotificationType,
          scheduled.title,
          scheduled.body,
          scheduled.data || undefined
        );
        
        await notificationRepository.markScheduledAsSent(scheduled.id);
        processed++;
      } catch (error) {
        logger.error(`Failed to process scheduled notification ${scheduled.id}:`, error);
      }
    }

    if (processed > 0) {
      logger.info(`Processed ${processed} scheduled notifications`);
    }

    return processed;
  }

  /**
   * Check if notification should be sent based on preferences
   */
  private shouldSendByType(
    prefs: { payment_requests: boolean; payment_reminders: boolean; payment_received: boolean; marketing: boolean },
    type: NotificationType
  ): boolean {
    switch (type) {
      case NotificationTypes.PAYMENT_REQUEST:
        return prefs.payment_requests;
      case NotificationTypes.PAYMENT_REMINDER:
        return prefs.payment_reminders;
      case NotificationTypes.PAYMENT_RECEIVED:
        return prefs.payment_received;
      case NotificationTypes.PAYMENT_CANCELLED:
      case NotificationTypes.PAYMENT_EXPIRED:
        return prefs.payment_requests; // Use same pref as requests
      default:
        return true;
    }
  }
}

export const pushNotificationService = new PushNotificationService();
export default pushNotificationService;
