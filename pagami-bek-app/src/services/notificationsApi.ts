import apiClient from './api';

interface RegisterTokenRequest {
  token: string;
  platform: 'ios' | 'android';
  deviceId?: string;
}

interface NotificationPreferences {
  paymentRequests: boolean;
  paymentReminders: boolean;
  paymentReceived: boolean;
  marketing: boolean;
}

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  read: boolean;
  createdAt: string;
}

interface NotificationListResponse {
  notifications: Notification[];
  unreadCount: number;
  hasMore: boolean;
}

export const notificationsApi = {
  /**
   * Register push notification token with backend
   */
  async registerToken(data: RegisterTokenRequest): Promise<void> {
    await apiClient.post('/notifications/token', data);
  },

  /**
   * Unregister push notification token
   */
  async unregisterToken(token: string): Promise<void> {
    await apiClient.delete('/notifications/token', { data: { token } });
  },

  /**
   * Get notification preferences
   */
  async getPreferences(): Promise<NotificationPreferences> {
    const response = await apiClient.get<NotificationPreferences>('/notifications/preferences');
    return response.data;
  },

  /**
   * Update notification preferences
   */
  async updatePreferences(preferences: Partial<NotificationPreferences>): Promise<NotificationPreferences> {
    const response = await apiClient.patch<NotificationPreferences>('/notifications/preferences', preferences);
    return response.data;
  },

  /**
   * Get notification history
   */
  async getNotifications(page = 1, limit = 20): Promise<NotificationListResponse> {
    const response = await apiClient.get<NotificationListResponse>('/notifications', {
      params: { page, limit },
    });
    return response.data;
  },

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string): Promise<void> {
    await apiClient.post(`/notifications/${notificationId}/read`);
  },

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(): Promise<void> {
    await apiClient.post('/notifications/read-all');
  },

  /**
   * Get unread notification count
   */
  async getUnreadCount(): Promise<number> {
    const response = await apiClient.get<{ count: number }>('/notifications/unread-count');
    return response.data.count;
  },

  /**
   * Delete a notification
   */
  async deleteNotification(notificationId: string): Promise<void> {
    await apiClient.delete(`/notifications/${notificationId}`);
  },

  /**
   * Delete all notifications
   */
  async deleteAllNotifications(): Promise<void> {
    await apiClient.delete('/notifications');
  },
};

export default notificationsApi;
