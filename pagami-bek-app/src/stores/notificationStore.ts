import { create } from 'zustand';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  registerForPushNotificationsAsync,
  getStoredPushToken,
  addNotificationReceivedListener,
  addNotificationResponseReceivedListener,
  removeNotificationSubscription,
  setBadgeCount,
  getDeepLinkFromNotification,
  NotificationTypes,
} from '../services/notificationService';
import notificationsApi from '../services/notificationsApi';

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  read: boolean;
  createdAt: string;
}

interface NotificationPreferences {
  paymentRequests: boolean;
  paymentReminders: boolean;
  paymentReceived: boolean;
  marketing: boolean;
}

interface NotificationStore {
  // State
  pushToken: string | null;
  isPermissionGranted: boolean;
  notifications: NotificationItem[];
  unreadCount: number;
  preferences: NotificationPreferences;
  hasMore: boolean;
  isLoading: boolean;
  error: string | null;
  
  // Listeners
  _notificationListener: Notifications.Subscription | null;
  _responseListener: Notifications.Subscription | null;
  
  // Callbacks
  onNotificationTap: ((deepLink: string) => void) | null;
  
  // Actions
  initialize: () => Promise<void>;
  cleanup: () => void;
  registerToken: () => Promise<string | null>;
  unregisterToken: () => Promise<void>;
  fetchNotifications: (page?: number) => Promise<void>;
  loadMore: () => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (notificationId: string) => Promise<void>;
  deleteAllNotifications: () => Promise<void>;
  fetchPreferences: () => Promise<void>;
  updatePreferences: (prefs: Partial<NotificationPreferences>) => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  setOnNotificationTap: (callback: (deepLink: string) => void) => void;
}

const defaultPreferences: NotificationPreferences = {
  paymentRequests: true,
  paymentReminders: true,
  paymentReceived: true,
  marketing: false,
};

export const useNotificationStore = create<NotificationStore>((set, get) => ({
  // Initial state
  pushToken: null,
  isPermissionGranted: false,
  notifications: [],
  unreadCount: 0,
  preferences: defaultPreferences,
  hasMore: false,
  isLoading: false,
  error: null,
  _notificationListener: null,
  _responseListener: null,
  onNotificationTap: null,
  
  // Initialize notifications
  initialize: async () => {
    try {
      // Try to get existing token
      const existingToken = await getStoredPushToken();
      if (existingToken) {
        set({ pushToken: existingToken, isPermissionGranted: true });
      }
      
      // Set up listeners
      const notificationListener = addNotificationReceivedListener((notification) => {
        console.log('Notification received:', notification);
        // Refresh unread count and notifications
        get().fetchUnreadCount();
        
        // Handle badge
        const currentCount = get().unreadCount;
        setBadgeCount(currentCount + 1);
      });
      
      const responseListener = addNotificationResponseReceivedListener((response) => {
        console.log('Notification tapped:', response);
        const deepLink = getDeepLinkFromNotification(response);
        if (deepLink && get().onNotificationTap) {
          get().onNotificationTap!(deepLink);
        }
        
        // Mark as read if we have notification ID in data
        const notificationId = response.notification.request.content.data?.notificationId as string | undefined;
        if (notificationId) {
          get().markAsRead(notificationId);
        }
      });
      
      set({
        _notificationListener: notificationListener,
        _responseListener: responseListener,
      });
      
      // Fetch initial data
      await Promise.all([
        get().fetchUnreadCount(),
        get().fetchPreferences(),
      ]);
    } catch (error) {
      console.error('Failed to initialize notifications:', error);
    }
  },
  
  // Cleanup listeners
  cleanup: () => {
    const { _notificationListener, _responseListener } = get();
    if (_notificationListener) {
      removeNotificationSubscription(_notificationListener);
    }
    if (_responseListener) {
      removeNotificationSubscription(_responseListener);
    }
    set({
      _notificationListener: null,
      _responseListener: null,
    });
  },
  
  // Register push token
  registerToken: async () => {
    try {
      const token = await registerForPushNotificationsAsync();
      
      if (token) {
        // Send to backend
        await notificationsApi.registerToken({
          token,
          platform: Platform.OS as 'ios' | 'android',
        });
        
        set({ pushToken: token, isPermissionGranted: true });
        return token;
      }
      
      set({ isPermissionGranted: false });
      return null;
    } catch (error) {
      console.error('Failed to register push token:', error);
      return null;
    }
  },
  
  // Unregister token
  unregisterToken: async () => {
    const { pushToken } = get();
    if (!pushToken) return;
    
    try {
      await notificationsApi.unregisterToken(pushToken);
      set({ pushToken: null });
    } catch (error) {
      console.error('Failed to unregister token:', error);
    }
  },
  
  // Fetch notifications
  fetchNotifications: async (page = 1) => {
    set({ isLoading: true, error: null });
    
    try {
      const response = await notificationsApi.getNotifications(page);
      
      if (page === 1) {
        set({
          notifications: response.notifications,
          unreadCount: response.unreadCount,
          hasMore: response.hasMore,
        });
      } else {
        set((state) => ({
          notifications: [...state.notifications, ...response.notifications],
          hasMore: response.hasMore,
        }));
      }
    } catch (error) {
      set({ error: 'Failed to load notifications' });
    } finally {
      set({ isLoading: false });
    }
  },
  
  // Load more notifications
  loadMore: async () => {
    const { notifications, hasMore, isLoading } = get();
    if (!hasMore || isLoading) return;
    
    const nextPage = Math.ceil(notifications.length / 20) + 1;
    await get().fetchNotifications(nextPage);
  },
  
  // Mark as read
  markAsRead: async (notificationId: string) => {
    try {
      await notificationsApi.markAsRead(notificationId);
      
      set((state) => ({
        notifications: state.notifications.map((n) =>
          n.id === notificationId ? { ...n, read: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }));
      
      // Update badge
      const newCount = get().unreadCount;
      await setBadgeCount(newCount);
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  },
  
  // Mark all as read
  markAllAsRead: async () => {
    try {
      await notificationsApi.markAllAsRead();
      
      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, read: true })),
        unreadCount: 0,
      }));
      
      await setBadgeCount(0);
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
    }
  },
  
  // Delete notification
  deleteNotification: async (notificationId: string) => {
    try {
      await notificationsApi.deleteNotification(notificationId);
      
      set((state) => {
        const notification = state.notifications.find((n) => n.id === notificationId);
        const wasUnread = notification && !notification.read;
        
        return {
          notifications: state.notifications.filter((n) => n.id !== notificationId),
          unreadCount: wasUnread ? Math.max(0, state.unreadCount - 1) : state.unreadCount,
        };
      });
    } catch (error) {
      console.error('Failed to delete notification:', error);
    }
  },
  
  // Delete all notifications
  deleteAllNotifications: async () => {
    try {
      await notificationsApi.deleteAllNotifications();
      set({ notifications: [], unreadCount: 0 });
      await setBadgeCount(0);
    } catch (error) {
      console.error('Failed to delete all notifications:', error);
    }
  },
  
  // Fetch preferences
  fetchPreferences: async () => {
    try {
      const preferences = await notificationsApi.getPreferences();
      set({ preferences });
    } catch (error) {
      console.error('Failed to fetch notification preferences:', error);
    }
  },
  
  // Update preferences
  updatePreferences: async (prefs: Partial<NotificationPreferences>) => {
    try {
      const updated = await notificationsApi.updatePreferences(prefs);
      set({ preferences: updated });
    } catch (error) {
      console.error('Failed to update notification preferences:', error);
      throw error;
    }
  },
  
  // Fetch unread count
  fetchUnreadCount: async () => {
    try {
      const count = await notificationsApi.getUnreadCount();
      set({ unreadCount: count });
      await setBadgeCount(count);
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
    }
  },
  
  // Set notification tap callback
  setOnNotificationTap: (callback: (deepLink: string) => void) => {
    set({ onNotificationTap: callback });
  },
}));

export { NotificationTypes };
