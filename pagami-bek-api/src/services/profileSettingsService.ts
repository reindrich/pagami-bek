/**
 * Profile Settings Service
 * Manages user profiles, preferences, and account settings
 */

export type NotificationChannel = 'push' | 'email' | 'sms' | 'in_app';
export type Language = 'en' | 'nl' | 'de' | 'fr' | 'es';
export type Currency = 'EUR' | 'USD' | 'GBP' | 'CHF';
export type DateFormat = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
export type TimeFormat = '12h' | '24h';
export type PrivacyLevel = 'public' | 'contacts' | 'private';

export interface UserProfile {
  id: number;
  email: string;
  phoneNumber: string;
  displayName: string;
  firstName?: string;
  lastName?: string;
  avatarUrl?: string;
  bio?: string;
  dateOfBirth?: Date;
  country?: string;
  city?: string;
  timezone: string;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationPreferences {
  paymentRequests: boolean;
  paymentReminders: boolean;
  paymentReceived: boolean;
  paymentSent: boolean;
  chatMessages: boolean;
  groupActivity: boolean;
  marketingEmails: boolean;
  weeklyDigest: boolean;
  channels: NotificationChannel[];
  quietHoursEnabled: boolean;
  quietHoursStart?: string; // HH:mm
  quietHoursEnd?: string; // HH:mm
}

export interface PrivacySettings {
  profileVisibility: PrivacyLevel;
  showEmail: boolean;
  showPhoneNumber: boolean;
  showActivity: boolean;
  allowSearchByEmail: boolean;
  allowSearchByPhone: boolean;
  showOnlineStatus: boolean;
  readReceipts: boolean;
}

export interface DisplayPreferences {
  language: Language;
  currency: Currency;
  dateFormat: DateFormat;
  timeFormat: TimeFormat;
  compactView: boolean;
  showAmounts: boolean;
  defaultRequestCurrency: Currency;
}

export interface SecuritySettings {
  twoFactorEnabled: boolean;
  twoFactorMethod?: 'sms' | 'authenticator' | 'email';
  biometricEnabled: boolean;
  sessionTimeout: number; // minutes
  loginNotifications: boolean;
  trustedDevices: TrustedDevice[];
  lastPasswordChange?: Date;
  passwordExpiryDays?: number;
}

export interface TrustedDevice {
  id: string;
  name: string;
  type: 'mobile' | 'tablet' | 'desktop' | 'unknown';
  lastUsed: Date;
  addedAt: Date;
  isCurrent: boolean;
}

export interface PaymentPreferences {
  defaultPaymentMethod?: string;
  preferredProvider?: 'mollie' | 'stripe';
  autoAcceptUnder?: number;
  defaultSplitMethod?: 'equal' | 'percentage' | 'exact';
  showPaymentHistory: boolean;
  savePaymentMethods: boolean;
}

export interface UserSettings {
  userId: number;
  notifications: NotificationPreferences;
  privacy: PrivacySettings;
  display: DisplayPreferences;
  security: SecuritySettings;
  payment: PaymentPreferences;
  updatedAt: Date;
}

export interface UpdateProfileRequest {
  displayName?: string;
  firstName?: string;
  lastName?: string;
  avatarUrl?: string;
  bio?: string;
  dateOfBirth?: Date;
  country?: string;
  city?: string;
  timezone?: string;
}

export interface LinkedAccount {
  id: string;
  userId: number;
  provider: 'google' | 'apple' | 'facebook' | 'bank';
  providerAccountId: string;
  email?: string;
  displayName?: string;
  linkedAt: Date;
}

export interface ActivityLogEntry {
  id: string;
  userId: number;
  action: string;
  details: string;
  ipAddress?: string;
  userAgent?: string;
  timestamp: Date;
}

export interface ExportDataRequest {
  userId: number;
  includeProfile: boolean;
  includeTransactions: boolean;
  includeContacts: boolean;
  includeMessages: boolean;
  format: 'json' | 'csv';
}

class ProfileSettingsService {
  private profiles: Map<number, UserProfile> = new Map();
  private settings: Map<number, UserSettings> = new Map();
  private linkedAccounts: Map<number, LinkedAccount[]> = new Map();
  private activityLogs: Map<number, ActivityLogEntry[]> = new Map();
  private deviceIdCounter = 0;
  private accountIdCounter = 0;
  private logIdCounter = 0;

  /**
   * Create a new user profile
   */
  createProfile(userId: number, email: string, phoneNumber: string, displayName: string): UserProfile {
    const now = new Date();
    const profile: UserProfile = {
      id: userId,
      email,
      phoneNumber,
      displayName,
      timezone: 'Europe/Amsterdam',
      isVerified: false,
      createdAt: now,
      updatedAt: now,
    };

    this.profiles.set(userId, profile);
    this.initializeDefaultSettings(userId);
    this.logActivity(userId, 'profile_created', 'Profile created');

    return profile;
  }

  /**
   * Get user profile by ID
   */
  getProfile(userId: number): UserProfile | undefined {
    return this.profiles.get(userId);
  }

  /**
   * Update user profile
   */
  updateProfile(userId: number, updates: UpdateProfileRequest): UserProfile | null {
    const profile = this.profiles.get(userId);
    if (!profile) return null;

    if (updates.displayName !== undefined) profile.displayName = updates.displayName;
    if (updates.firstName !== undefined) profile.firstName = updates.firstName;
    if (updates.lastName !== undefined) profile.lastName = updates.lastName;
    if (updates.avatarUrl !== undefined) profile.avatarUrl = updates.avatarUrl;
    if (updates.bio !== undefined) profile.bio = updates.bio;
    if (updates.dateOfBirth !== undefined) profile.dateOfBirth = updates.dateOfBirth;
    if (updates.country !== undefined) profile.country = updates.country;
    if (updates.city !== undefined) profile.city = updates.city;
    if (updates.timezone !== undefined) profile.timezone = updates.timezone;

    profile.updatedAt = new Date();
    this.logActivity(userId, 'profile_updated', 'Profile information updated');

    return profile;
  }

  /**
   * Update email with verification required
   */
  updateEmail(userId: number, newEmail: string): { success: boolean; verificationRequired: boolean } {
    const profile = this.profiles.get(userId);
    if (!profile) return { success: false, verificationRequired: false };

    // In real implementation, this would send verification email
    profile.email = newEmail;
    profile.isVerified = false;
    profile.updatedAt = new Date();

    this.logActivity(userId, 'email_changed', `Email changed to ${newEmail}`);

    return { success: true, verificationRequired: true };
  }

  /**
   * Update phone number
   */
  updatePhoneNumber(userId: number, newPhone: string): { success: boolean; verificationRequired: boolean } {
    const profile = this.profiles.get(userId);
    if (!profile) return { success: false, verificationRequired: false };

    profile.phoneNumber = newPhone;
    profile.updatedAt = new Date();

    this.logActivity(userId, 'phone_changed', 'Phone number updated');

    return { success: true, verificationRequired: true };
  }

  /**
   * Initialize default settings for a user
   */
  private initializeDefaultSettings(userId: number): void {
    const settings: UserSettings = {
      userId,
      notifications: {
        paymentRequests: true,
        paymentReminders: true,
        paymentReceived: true,
        paymentSent: true,
        chatMessages: true,
        groupActivity: true,
        marketingEmails: false,
        weeklyDigest: true,
        channels: ['push', 'in_app'],
        quietHoursEnabled: false,
      },
      privacy: {
        profileVisibility: 'contacts',
        showEmail: false,
        showPhoneNumber: false,
        showActivity: true,
        allowSearchByEmail: true,
        allowSearchByPhone: true,
        showOnlineStatus: true,
        readReceipts: true,
      },
      display: {
        language: 'en',
        currency: 'EUR',
        dateFormat: 'DD/MM/YYYY',
        timeFormat: '24h',
        compactView: false,
        showAmounts: true,
        defaultRequestCurrency: 'EUR',
      },
      security: {
        twoFactorEnabled: false,
        biometricEnabled: false,
        sessionTimeout: 30,
        loginNotifications: true,
        trustedDevices: [],
      },
      payment: {
        showPaymentHistory: true,
        savePaymentMethods: true,
      },
      updatedAt: new Date(),
    };

    this.settings.set(userId, settings);
  }

  /**
   * Get user settings
   */
  getSettings(userId: number): UserSettings | undefined {
    return this.settings.get(userId);
  }

  /**
   * Update notification preferences
   */
  updateNotificationPreferences(userId: number, prefs: Partial<NotificationPreferences>): UserSettings | null {
    const settings = this.settings.get(userId);
    if (!settings) return null;

    settings.notifications = { ...settings.notifications, ...prefs };
    settings.updatedAt = new Date();

    this.logActivity(userId, 'notifications_updated', 'Notification preferences updated');

    return settings;
  }

  /**
   * Update privacy settings
   */
  updatePrivacySettings(userId: number, prefs: Partial<PrivacySettings>): UserSettings | null {
    const settings = this.settings.get(userId);
    if (!settings) return null;

    settings.privacy = { ...settings.privacy, ...prefs };
    settings.updatedAt = new Date();

    this.logActivity(userId, 'privacy_updated', 'Privacy settings updated');

    return settings;
  }

  /**
   * Update display preferences
   */
  updateDisplayPreferences(userId: number, prefs: Partial<DisplayPreferences>): UserSettings | null {
    const settings = this.settings.get(userId);
    if (!settings) return null;

    settings.display = { ...settings.display, ...prefs };
    settings.updatedAt = new Date();

    this.logActivity(userId, 'display_updated', 'Display preferences updated');

    return settings;
  }

  /**
   * Update security settings
   */
  updateSecuritySettings(userId: number, prefs: Partial<SecuritySettings>): UserSettings | null {
    const settings = this.settings.get(userId);
    if (!settings) return null;

    // Don't overwrite trusted devices
    const { trustedDevices, ...restPrefs } = prefs;
    settings.security = { ...settings.security, ...restPrefs };
    settings.updatedAt = new Date();

    this.logActivity(userId, 'security_updated', 'Security settings updated');

    return settings;
  }

  /**
   * Enable two-factor authentication
   */
  enableTwoFactor(userId: number, method: 'sms' | 'authenticator' | 'email'): { success: boolean; secret?: string } {
    const settings = this.settings.get(userId);
    if (!settings) return { success: false };

    settings.security.twoFactorEnabled = true;
    settings.security.twoFactorMethod = method;
    settings.updatedAt = new Date();

    this.logActivity(userId, '2fa_enabled', `Two-factor authentication enabled via ${method}`);

    // In real implementation, would return TOTP secret for authenticator
    return { success: true, secret: method === 'authenticator' ? 'MOCK_SECRET_KEY' : undefined };
  }

  /**
   * Disable two-factor authentication
   */
  disableTwoFactor(userId: number): boolean {
    const settings = this.settings.get(userId);
    if (!settings) return false;

    settings.security.twoFactorEnabled = false;
    settings.security.twoFactorMethod = undefined;
    settings.updatedAt = new Date();

    this.logActivity(userId, '2fa_disabled', 'Two-factor authentication disabled');

    return true;
  }

  /**
   * Update payment preferences
   */
  updatePaymentPreferences(userId: number, prefs: Partial<PaymentPreferences>): UserSettings | null {
    const settings = this.settings.get(userId);
    if (!settings) return null;

    settings.payment = { ...settings.payment, ...prefs };
    settings.updatedAt = new Date();

    this.logActivity(userId, 'payment_prefs_updated', 'Payment preferences updated');

    return settings;
  }

  /**
   * Add a trusted device
   */
  addTrustedDevice(userId: number, name: string, type: TrustedDevice['type']): TrustedDevice | null {
    const settings = this.settings.get(userId);
    if (!settings) return null;

    const device: TrustedDevice = {
      id: `device_${++this.deviceIdCounter}`,
      name,
      type,
      lastUsed: new Date(),
      addedAt: new Date(),
      isCurrent: true,
    };

    // Set all other devices as not current
    settings.security.trustedDevices.forEach((d) => (d.isCurrent = false));
    settings.security.trustedDevices.push(device);
    settings.updatedAt = new Date();

    this.logActivity(userId, 'device_added', `Trusted device added: ${name}`);

    return device;
  }

  /**
   * Remove a trusted device
   */
  removeTrustedDevice(userId: number, deviceId: string): boolean {
    const settings = this.settings.get(userId);
    if (!settings) return false;

    const index = settings.security.trustedDevices.findIndex((d) => d.id === deviceId);
    if (index === -1) return false;

    const device = settings.security.trustedDevices[index];
    settings.security.trustedDevices.splice(index, 1);
    settings.updatedAt = new Date();

    this.logActivity(userId, 'device_removed', `Trusted device removed: ${device.name}`);

    return true;
  }

  /**
   * Get trusted devices
   */
  getTrustedDevices(userId: number): TrustedDevice[] {
    const settings = this.settings.get(userId);
    return settings?.security.trustedDevices || [];
  }

  /**
   * Link an external account
   */
  linkAccount(userId: number, provider: LinkedAccount['provider'], providerAccountId: string, email?: string, displayName?: string): LinkedAccount {
    const account: LinkedAccount = {
      id: `linked_${++this.accountIdCounter}`,
      userId,
      provider,
      providerAccountId,
      email,
      displayName,
      linkedAt: new Date(),
    };

    const accounts = this.linkedAccounts.get(userId) || [];
    accounts.push(account);
    this.linkedAccounts.set(userId, accounts);

    this.logActivity(userId, 'account_linked', `${provider} account linked`);

    return account;
  }

  /**
   * Unlink an external account
   */
  unlinkAccount(userId: number, accountId: string): boolean {
    const accounts = this.linkedAccounts.get(userId);
    if (!accounts) return false;

    const index = accounts.findIndex((a) => a.id === accountId);
    if (index === -1) return false;

    const account = accounts[index];
    accounts.splice(index, 1);

    this.logActivity(userId, 'account_unlinked', `${account.provider} account unlinked`);

    return true;
  }

  /**
   * Get linked accounts
   */
  getLinkedAccounts(userId: number): LinkedAccount[] {
    return this.linkedAccounts.get(userId) || [];
  }

  /**
   * Log user activity
   */
  logActivity(userId: number, action: string, details: string, ipAddress?: string, userAgent?: string): void {
    const entry: ActivityLogEntry = {
      id: `log_${++this.logIdCounter}`,
      userId,
      action,
      details,
      ipAddress,
      userAgent,
      timestamp: new Date(),
    };

    const logs = this.activityLogs.get(userId) || [];
    logs.push(entry);
    this.activityLogs.set(userId, logs);
  }

  /**
   * Get activity log
   */
  getActivityLog(userId: number, limit?: number): ActivityLogEntry[] {
    const logs = this.activityLogs.get(userId) || [];
    const sorted = [...logs].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    return limit ? sorted.slice(0, limit) : sorted;
  }

  /**
   * Export user data (GDPR compliance)
   */
  exportUserData(request: ExportDataRequest): object {
    const data: Record<string, any> = {
      exportedAt: new Date().toISOString(),
      userId: request.userId,
    };

    if (request.includeProfile) {
      data.profile = this.profiles.get(request.userId);
      data.settings = this.settings.get(request.userId);
    }

    if (request.includeContacts) {
      data.linkedAccounts = this.linkedAccounts.get(request.userId) || [];
    }

    // In real implementation, would include transactions and messages from other services
    data.activityLog = this.activityLogs.get(request.userId) || [];

    return data;
  }

  /**
   * Delete user account (GDPR compliance)
   */
  deleteAccount(userId: number): boolean {
    const profile = this.profiles.get(userId);
    if (!profile) return false;

    this.logActivity(userId, 'account_deleted', 'Account deletion requested');

    this.profiles.delete(userId);
    this.settings.delete(userId);
    this.linkedAccounts.delete(userId);
    // Keep activity logs for audit purposes but anonymize
    const logs = this.activityLogs.get(userId) || [];
    logs.forEach((log) => (log.userId = 0));

    return true;
  }

  /**
   * Verify email
   */
  verifyEmail(userId: number): boolean {
    const profile = this.profiles.get(userId);
    if (!profile) return false;

    profile.isVerified = true;
    profile.updatedAt = new Date();

    this.logActivity(userId, 'email_verified', 'Email address verified');

    return true;
  }

  /**
   * Change password (updates last changed date)
   */
  changePassword(userId: number): boolean {
    const settings = this.settings.get(userId);
    if (!settings) return false;

    settings.security.lastPasswordChange = new Date();
    settings.updatedAt = new Date();

    this.logActivity(userId, 'password_changed', 'Password changed');

    return true;
  }

  /**
   * Check if password needs to be changed
   */
  isPasswordExpired(userId: number): boolean {
    const settings = this.settings.get(userId);
    if (!settings || !settings.security.passwordExpiryDays || !settings.security.lastPasswordChange) {
      return false;
    }

    const expiryDate = new Date(settings.security.lastPasswordChange);
    expiryDate.setDate(expiryDate.getDate() + settings.security.passwordExpiryDays);

    return new Date() > expiryDate;
  }

  /**
   * Set quiet hours
   */
  setQuietHours(userId: number, enabled: boolean, start?: string, end?: string): boolean {
    const settings = this.settings.get(userId);
    if (!settings) return false;

    settings.notifications.quietHoursEnabled = enabled;
    if (start) settings.notifications.quietHoursStart = start;
    if (end) settings.notifications.quietHoursEnd = end;
    settings.updatedAt = new Date();

    this.logActivity(userId, 'quiet_hours_updated', `Quiet hours ${enabled ? 'enabled' : 'disabled'}`);

    return true;
  }

  /**
   * Check if currently in quiet hours
   */
  isInQuietHours(userId: number): boolean {
    const settings = this.settings.get(userId);
    if (!settings || !settings.notifications.quietHoursEnabled) return false;

    const { quietHoursStart, quietHoursEnd } = settings.notifications;
    if (!quietHoursStart || !quietHoursEnd) return false;

    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    // Handle overnight quiet hours (e.g., 22:00 to 07:00)
    if (quietHoursStart > quietHoursEnd) {
      return currentTime >= quietHoursStart || currentTime < quietHoursEnd;
    }

    return currentTime >= quietHoursStart && currentTime < quietHoursEnd;
  }

  /**
   * Get available languages
   */
  getAvailableLanguages(): { code: Language; name: string }[] {
    return [
      { code: 'en', name: 'English' },
      { code: 'nl', name: 'Nederlands' },
      { code: 'de', name: 'Deutsch' },
      { code: 'fr', name: 'Français' },
      { code: 'es', name: 'Español' },
    ];
  }

  /**
   * Get available currencies
   */
  getAvailableCurrencies(): { code: Currency; name: string; symbol: string }[] {
    return [
      { code: 'EUR', name: 'Euro', symbol: '€' },
      { code: 'USD', name: 'US Dollar', symbol: '$' },
      { code: 'GBP', name: 'British Pound', symbol: '£' },
      { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF' },
    ];
  }

  /**
   * Get available timezones
   */
  getAvailableTimezones(): string[] {
    return [
      'Europe/Amsterdam',
      'Europe/London',
      'Europe/Paris',
      'Europe/Berlin',
      'Europe/Madrid',
      'America/New_York',
      'America/Los_Angeles',
      'America/Chicago',
      'Asia/Tokyo',
      'Asia/Shanghai',
      'Australia/Sydney',
    ];
  }

  /**
   * Clear all data (for testing)
   */
  clear(): void {
    this.profiles.clear();
    this.settings.clear();
    this.linkedAccounts.clear();
    this.activityLogs.clear();
    this.deviceIdCounter = 0;
    this.accountIdCounter = 0;
    this.logIdCounter = 0;
  }
}

export const profileSettingsService = new ProfileSettingsService();
export default ProfileSettingsService;
