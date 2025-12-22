import db from '../services/database';

export interface PushToken {
  id: number;
  user_id: number;
  token: string;
  platform: 'ios' | 'android';
  device_id: string | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface NotificationPreferences {
  id: number;
  user_id: number;
  payment_requests: boolean;
  payment_reminders: boolean;
  payment_received: boolean;
  marketing: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Notification {
  id: number;
  user_id: number;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  read: boolean;
  sent_at: Date;
  read_at: Date | null;
  created_at: Date;
}

export interface ScheduledNotification {
  id: number;
  user_id: number;
  request_id: number | null;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  scheduled_for: Date;
  sent: boolean;
  sent_at: Date | null;
  cancelled: boolean;
  created_at: Date;
}

export interface CreateTokenInput {
  userId: number;
  token: string;
  platform: 'ios' | 'android';
  deviceId?: string;
}

export interface CreateNotificationInput {
  userId: number;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

export interface ScheduleNotificationInput {
  userId: number;
  requestId?: number;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  scheduledFor: Date;
}

export const notificationRepository = {
  // Push Token Management
  
  async upsertToken(input: CreateTokenInput): Promise<PushToken> {
    const { userId, token, platform, deviceId } = input;
    
    const result = await db.query<PushToken>(
      `INSERT INTO push_tokens (user_id, token, platform, device_id)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (token) DO UPDATE SET
         user_id = $1,
         platform = $3,
         device_id = $4,
         is_active = true,
         updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [userId, token, platform, deviceId || null]
    );
    
    return result.rows[0];
  },
  
  async deactivateToken(token: string): Promise<void> {
    await db.query(
      `UPDATE push_tokens SET is_active = false WHERE token = $1`,
      [token]
    );
  },
  
  async getActiveTokensForUser(userId: number): Promise<PushToken[]> {
    const result = await db.query<PushToken>(
      `SELECT * FROM push_tokens WHERE user_id = $1 AND is_active = true`,
      [userId]
    );
    return result.rows;
  },
  
  async getActiveTokensForUsers(userIds: number[]): Promise<PushToken[]> {
    if (userIds.length === 0) return [];
    
    const result = await db.query<PushToken>(
      `SELECT * FROM push_tokens 
       WHERE user_id = ANY($1) AND is_active = true`,
      [userIds]
    );
    return result.rows;
  },
  
  // Notification Preferences
  
  async getPreferences(userId: number): Promise<NotificationPreferences | null> {
    const result = await db.query<NotificationPreferences>(
      `SELECT * FROM notification_preferences WHERE user_id = $1`,
      [userId]
    );
    return result.rows[0] || null;
  },
  
  async upsertPreferences(
    userId: number,
    prefs: Partial<Omit<NotificationPreferences, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
  ): Promise<NotificationPreferences> {
    // Get current preferences or defaults
    const current = await this.getPreferences(userId);
    const merged = {
      payment_requests: prefs.payment_requests ?? current?.payment_requests ?? true,
      payment_reminders: prefs.payment_reminders ?? current?.payment_reminders ?? true,
      payment_received: prefs.payment_received ?? current?.payment_received ?? true,
      marketing: prefs.marketing ?? current?.marketing ?? false,
    };
    
    const result = await db.query<NotificationPreferences>(
      `INSERT INTO notification_preferences (user_id, payment_requests, payment_reminders, payment_received, marketing)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id) DO UPDATE SET
         payment_requests = $2,
         payment_reminders = $3,
         payment_received = $4,
         marketing = $5,
         updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [userId, merged.payment_requests, merged.payment_reminders, merged.payment_received, merged.marketing]
    );
    
    return result.rows[0];
  },
  
  // Notification History
  
  async createNotification(input: CreateNotificationInput): Promise<Notification> {
    const { userId, type, title, body, data } = input;
    
    const result = await db.query<Notification>(
      `INSERT INTO notifications (user_id, type, title, body, data)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [userId, type, title, body, data ? JSON.stringify(data) : null]
    );
    
    return result.rows[0];
  },
  
  async getNotifications(
    userId: number,
    page = 1,
    limit = 20
  ): Promise<{ notifications: Notification[]; total: number }> {
    const offset = (page - 1) * limit;
    
    const [notificationsResult, countResult] = await Promise.all([
      db.query<Notification>(
        `SELECT * FROM notifications 
         WHERE user_id = $1 
         ORDER BY created_at DESC 
         LIMIT $2 OFFSET $3`,
        [userId, limit, offset]
      ),
      db.query<{ count: string }>(
        `SELECT COUNT(*) as count FROM notifications WHERE user_id = $1`,
        [userId]
      ),
    ]);
    
    return {
      notifications: notificationsResult.rows,
      total: parseInt(countResult.rows[0]?.count || '0'),
    };
  },
  
  async getUnreadCount(userId: number): Promise<number> {
    const result = await db.query<{ count: string }>(
      `SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND read = false`,
      [userId]
    );
    return parseInt(result.rows[0]?.count || '0');
  },
  
  async markAsRead(notificationId: number, userId: number): Promise<void> {
    await db.query(
      `UPDATE notifications SET read = true, read_at = CURRENT_TIMESTAMP 
       WHERE id = $1 AND user_id = $2`,
      [notificationId, userId]
    );
  },
  
  async markAllAsRead(userId: number): Promise<void> {
    await db.query(
      `UPDATE notifications SET read = true, read_at = CURRENT_TIMESTAMP 
       WHERE user_id = $1 AND read = false`,
      [userId]
    );
  },
  
  async deleteNotification(notificationId: number, userId: number): Promise<void> {
    await db.query(
      `DELETE FROM notifications WHERE id = $1 AND user_id = $2`,
      [notificationId, userId]
    );
  },
  
  async deleteAllNotifications(userId: number): Promise<void> {
    await db.query(
      `DELETE FROM notifications WHERE user_id = $1`,
      [userId]
    );
  },
  
  // Scheduled Notifications
  
  async scheduleNotification(input: ScheduleNotificationInput): Promise<ScheduledNotification> {
    const { userId, requestId, type, title, body, data, scheduledFor } = input;
    
    const result = await db.query<ScheduledNotification>(
      `INSERT INTO scheduled_notifications (user_id, request_id, type, title, body, data, scheduled_for)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [userId, requestId || null, type, title, body, data ? JSON.stringify(data) : null, scheduledFor]
    );
    
    return result.rows[0];
  },
  
  async getPendingScheduledNotifications(limit = 100): Promise<ScheduledNotification[]> {
    const result = await db.query<ScheduledNotification>(
      `SELECT * FROM scheduled_notifications 
       WHERE sent = false AND cancelled = false AND scheduled_for <= CURRENT_TIMESTAMP
       ORDER BY scheduled_for ASC
       LIMIT $1`,
      [limit]
    );
    return result.rows;
  },
  
  async markScheduledAsSent(notificationId: number): Promise<void> {
    await db.query(
      `UPDATE scheduled_notifications SET sent = true, sent_at = CURRENT_TIMESTAMP 
       WHERE id = $1`,
      [notificationId]
    );
  },
  
  async cancelScheduledNotification(notificationId: number): Promise<void> {
    await db.query(
      `UPDATE scheduled_notifications SET cancelled = true WHERE id = $1`,
      [notificationId]
    );
  },
  
  async cancelScheduledNotificationsForRequest(requestId: number): Promise<void> {
    await db.query(
      `UPDATE scheduled_notifications SET cancelled = true 
       WHERE request_id = $1 AND sent = false`,
      [requestId]
    );
  },
};

export default notificationRepository;
