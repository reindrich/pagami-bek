import { describe, it, expect, beforeEach } from 'vitest';
import ProfileSettingsService from '../../src/services/profileSettingsService';

console.log('Starting test suite...');

describe('Profile Settings Service', () => {
  let service: ProfileSettingsService;
  const userId = 1;
  const email = 'test@example.com';
  const phoneNumber = '+31612345678';
  const displayName = 'Test User';

  beforeEach(() => {
    service = new ProfileSettingsService();
  });

  describe('Profile Management', () => {
    it('should create a profile', () => {
      const profile = service.createProfile(userId, email, phoneNumber, displayName);

      expect(profile.id).toBe(userId);
      expect(profile.email).toBe(email);
      expect(profile.phoneNumber).toBe(phoneNumber);
      expect(profile.displayName).toBe(displayName);
      expect(profile.isVerified).toBe(false);
    });

    it('should initialize default settings on profile creation', () => {
      service.createProfile(userId, email, phoneNumber, displayName);
      const settings = service.getSettings(userId);

      expect(settings).toBeDefined();
      expect(settings?.notifications.paymentRequests).toBe(true);
      expect(settings?.privacy.profileVisibility).toBe('contacts');
      expect(settings?.display.language).toBe('en');
    });

    it('should get profile by ID', () => {
      service.createProfile(userId, email, phoneNumber, displayName);
      const profile = service.getProfile(userId);

      expect(profile).toBeDefined();
      expect(profile?.email).toBe(email);
    });

    it('should return undefined for non-existent profile', () => {
      expect(service.getProfile(999)).toBeUndefined();
    });

    it('should update profile', () => {
      service.createProfile(userId, email, phoneNumber, displayName);
      const updated = service.updateProfile(userId, {
        firstName: 'John',
        lastName: 'Doe',
        bio: 'Test bio',
        country: 'Netherlands',
      });

      expect(updated?.firstName).toBe('John');
      expect(updated?.lastName).toBe('Doe');
      expect(updated?.bio).toBe('Test bio');
      expect(updated?.country).toBe('Netherlands');
    });

    it('should update email with verification required', () => {
      service.createProfile(userId, email, phoneNumber, displayName);
      const result = service.updateEmail(userId, 'new@example.com');

      expect(result.success).toBe(true);
      expect(result.verificationRequired).toBe(true);

      const profile = service.getProfile(userId);
      expect(profile?.email).toBe('new@example.com');
      expect(profile?.isVerified).toBe(false);
    });

    it('should update phone number', () => {
      service.createProfile(userId, email, phoneNumber, displayName);
      const result = service.updatePhoneNumber(userId, '+31687654321');

      expect(result.success).toBe(true);
      const profile = service.getProfile(userId);
      expect(profile?.phoneNumber).toBe('+31687654321');
    });

    it('should verify email', () => {
      service.createProfile(userId, email, phoneNumber, displayName);
      const verified = service.verifyEmail(userId);

      expect(verified).toBe(true);
      const profile = service.getProfile(userId);
      expect(profile?.isVerified).toBe(true);
    });
  });

  describe('Notification Preferences', () => {
    beforeEach(() => {
      service.createProfile(userId, email, phoneNumber, displayName);
    });

    it('should update notification preferences', () => {
      const settings = service.updateNotificationPreferences(userId, {
        paymentRequests: false,
        marketingEmails: true,
      });

      expect(settings?.notifications.paymentRequests).toBe(false);
      expect(settings?.notifications.marketingEmails).toBe(true);
    });

    it('should update notification channels', () => {
      const settings = service.updateNotificationPreferences(userId, {
        channels: ['push', 'email', 'sms'],
      });

      expect(settings?.notifications.channels).toHaveLength(3);
      expect(settings?.notifications.channels).toContain('email');
    });

    it('should set quiet hours', () => {
      const success = service.setQuietHours(userId, true, '22:00', '07:00');

      expect(success).toBe(true);
      const settings = service.getSettings(userId);
      expect(settings?.notifications.quietHoursEnabled).toBe(true);
      expect(settings?.notifications.quietHoursStart).toBe('22:00');
      expect(settings?.notifications.quietHoursEnd).toBe('07:00');
    });

    it('should disable quiet hours', () => {
      service.setQuietHours(userId, true, '22:00', '07:00');
      service.setQuietHours(userId, false);

      const settings = service.getSettings(userId);
      expect(settings?.notifications.quietHoursEnabled).toBe(false);
    });
  });

  describe('Privacy Settings', () => {
    beforeEach(() => {
      service.createProfile(userId, email, phoneNumber, displayName);
    });

    it('should update privacy settings', () => {
      const settings = service.updatePrivacySettings(userId, {
        profileVisibility: 'public',
        showEmail: true,
        showOnlineStatus: false,
      });

      expect(settings?.privacy.profileVisibility).toBe('public');
      expect(settings?.privacy.showEmail).toBe(true);
      expect(settings?.privacy.showOnlineStatus).toBe(false);
    });

    it('should disable search by email/phone', () => {
      const settings = service.updatePrivacySettings(userId, {
        allowSearchByEmail: false,
        allowSearchByPhone: false,
      });

      expect(settings?.privacy.allowSearchByEmail).toBe(false);
      expect(settings?.privacy.allowSearchByPhone).toBe(false);
    });
  });

  describe('Display Preferences', () => {
    beforeEach(() => {
      service.createProfile(userId, email, phoneNumber, displayName);
    });

    it('should update display preferences', () => {
      const settings = service.updateDisplayPreferences(userId, {
        language: 'nl',
        currency: 'USD',
        dateFormat: 'MM/DD/YYYY',
        timeFormat: '12h',
      });

      expect(settings?.display.language).toBe('nl');
      expect(settings?.display.currency).toBe('USD');
      expect(settings?.display.dateFormat).toBe('MM/DD/YYYY');
      expect(settings?.display.timeFormat).toBe('12h');
    });

    it('should update compact view setting', () => {
      const settings = service.updateDisplayPreferences(userId, {
        compactView: true,
      });

      expect(settings?.display.compactView).toBe(true);
    });
  });

  describe('Security Settings', () => {
    beforeEach(() => {
      service.createProfile(userId, email, phoneNumber, displayName);
    });

    it('should update security settings', () => {
      const settings = service.updateSecuritySettings(userId, {
        biometricEnabled: true,
        sessionTimeout: 60,
        loginNotifications: false,
      });

      expect(settings?.security.biometricEnabled).toBe(true);
      expect(settings?.security.sessionTimeout).toBe(60);
      expect(settings?.security.loginNotifications).toBe(false);
    });

    it('should enable two-factor authentication', () => {
      const result = service.enableTwoFactor(userId, 'sms');

      expect(result.success).toBe(true);
      const settings = service.getSettings(userId);
      expect(settings?.security.twoFactorEnabled).toBe(true);
      expect(settings?.security.twoFactorMethod).toBe('sms');
    });

    it('should return secret for authenticator 2FA', () => {
      const result = service.enableTwoFactor(userId, 'authenticator');

      expect(result.success).toBe(true);
      expect(result.secret).toBeDefined();
    });

    it('should disable two-factor authentication', () => {
      service.enableTwoFactor(userId, 'sms');
      const success = service.disableTwoFactor(userId);

      expect(success).toBe(true);
      const settings = service.getSettings(userId);
      expect(settings?.security.twoFactorEnabled).toBe(false);
    });

    it('should change password and update timestamp', () => {
      const success = service.changePassword(userId);

      expect(success).toBe(true);
      const settings = service.getSettings(userId);
      expect(settings?.security.lastPasswordChange).toBeDefined();
    });

    it('should check password expiry', () => {
      service.updateSecuritySettings(userId, { passwordExpiryDays: 90 });
      service.changePassword(userId);

      const expired = service.isPasswordExpired(userId);
      expect(expired).toBe(false);
    });
  });

  describe('Payment Preferences', () => {
    beforeEach(() => {
      service.createProfile(userId, email, phoneNumber, displayName);
    });

    it('should update payment preferences', () => {
      const settings = service.updatePaymentPreferences(userId, {
        defaultPaymentMethod: 'ideal',
        preferredProvider: 'mollie',
        autoAcceptUnder: 25,
      });

      expect(settings?.payment.defaultPaymentMethod).toBe('ideal');
      expect(settings?.payment.preferredProvider).toBe('mollie');
      expect(settings?.payment.autoAcceptUnder).toBe(25);
    });

    it('should update default split method', () => {
      const settings = service.updatePaymentPreferences(userId, {
        defaultSplitMethod: 'percentage',
      });

      expect(settings?.payment.defaultSplitMethod).toBe('percentage');
    });
  });

  describe('Trusted Devices', () => {
    beforeEach(() => {
      service.createProfile(userId, email, phoneNumber, displayName);
    });

    it('should add a trusted device', () => {
      const device = service.addTrustedDevice(userId, 'iPhone 15', 'mobile');

      expect(device).toBeDefined();
      expect(device?.name).toBe('iPhone 15');
      expect(device?.type).toBe('mobile');
      expect(device?.isCurrent).toBe(true);
    });

    it('should set previous device as not current', () => {
      service.addTrustedDevice(userId, 'iPhone 14', 'mobile');
      service.addTrustedDevice(userId, 'iPhone 15', 'mobile');

      const devices = service.getTrustedDevices(userId);
      const iphone14 = devices.find((d) => d.name === 'iPhone 14');
      const iphone15 = devices.find((d) => d.name === 'iPhone 15');

      expect(iphone14?.isCurrent).toBe(false);
      expect(iphone15?.isCurrent).toBe(true);
    });

    it('should get trusted devices', () => {
      service.addTrustedDevice(userId, 'iPhone 15', 'mobile');
      service.addTrustedDevice(userId, 'MacBook Pro', 'desktop');

      const devices = service.getTrustedDevices(userId);
      expect(devices).toHaveLength(2);
    });

    it('should remove a trusted device', () => {
      const device = service.addTrustedDevice(userId, 'iPhone 15', 'mobile');
      const removed = service.removeTrustedDevice(userId, device!.id);

      expect(removed).toBe(true);
      expect(service.getTrustedDevices(userId)).toHaveLength(0);
    });
  });

  describe('Linked Accounts', () => {
    beforeEach(() => {
      service.createProfile(userId, email, phoneNumber, displayName);
    });

    it('should link an account', () => {
      const account = service.linkAccount(userId, 'google', 'google-123', 'user@gmail.com', 'Google User');

      expect(account.provider).toBe('google');
      expect(account.providerAccountId).toBe('google-123');
      expect(account.email).toBe('user@gmail.com');
    });

    it('should get linked accounts', () => {
      service.linkAccount(userId, 'google', 'google-123');
      service.linkAccount(userId, 'apple', 'apple-456');

      const accounts = service.getLinkedAccounts(userId);
      expect(accounts).toHaveLength(2);
    });

    it('should unlink an account', () => {
      const account = service.linkAccount(userId, 'google', 'google-123');
      const removed = service.unlinkAccount(userId, account.id);

      expect(removed).toBe(true);
      expect(service.getLinkedAccounts(userId)).toHaveLength(0);
    });

    it('should return false for non-existent account', () => {
      const removed = service.unlinkAccount(userId, 'fake-id');
      expect(removed).toBe(false);
    });
  });

  describe('Activity Log', () => {
    beforeEach(() => {
      service.createProfile(userId, email, phoneNumber, displayName);
    });

    it('should log activities', () => {
      service.updateProfile(userId, { firstName: 'John' });
      service.updateEmail(userId, 'new@example.com');

      const logs = service.getActivityLog(userId);
      expect(logs.length).toBeGreaterThan(0);
    });

    it('should limit activity log results', () => {
      for (let i = 0; i < 10; i++) {
        service.updateProfile(userId, { firstName: `Name${i}` });
      }

      const logs = service.getActivityLog(userId, 5);
      expect(logs).toHaveLength(5);
    });

    it('should sort logs by newest first', () => {
      service.updateProfile(userId, { firstName: 'First' });
      service.updateProfile(userId, { firstName: 'Second' });

      const logs = service.getActivityLog(userId);
      expect(logs[0].timestamp.getTime()).toBeGreaterThanOrEqual(logs[1].timestamp.getTime());
    });
  });

  describe('Data Export (GDPR)', () => {
    beforeEach(() => {
      service.createProfile(userId, email, phoneNumber, displayName);
    });

    it('should export user data', () => {
      const data = service.exportUserData({
        userId,
        includeProfile: true,
        includeTransactions: true,
        includeContacts: true,
        includeMessages: true,
        format: 'json',
      });

      expect(data).toHaveProperty('exportedAt');
      expect(data).toHaveProperty('profile');
      expect(data).toHaveProperty('settings');
    });

    it('should include activity log in export', () => {
      service.updateProfile(userId, { firstName: 'John' });

      const data = service.exportUserData({
        userId,
        includeProfile: true,
        includeTransactions: false,
        includeContacts: false,
        includeMessages: false,
        format: 'json',
      }) as any;

      expect(data.activityLog.length).toBeGreaterThan(0);
    });
  });

  describe('Account Deletion (GDPR)', () => {
    beforeEach(() => {
      service.createProfile(userId, email, phoneNumber, displayName);
    });

    it('should delete account', () => {
      const deleted = service.deleteAccount(userId);

      expect(deleted).toBe(true);
      expect(service.getProfile(userId)).toBeUndefined();
      expect(service.getSettings(userId)).toBeUndefined();
    });

    it('should return false for non-existent account', () => {
      const deleted = service.deleteAccount(999);
      expect(deleted).toBe(false);
    });
  });

  describe('Available Options', () => {
    it('should get available languages', () => {
      const languages = service.getAvailableLanguages();

      expect(languages.length).toBeGreaterThan(0);
      expect(languages.find((l) => l.code === 'en')).toBeDefined();
      expect(languages.find((l) => l.code === 'nl')).toBeDefined();
    });

    it('should get available currencies', () => {
      const currencies = service.getAvailableCurrencies();

      expect(currencies.length).toBeGreaterThan(0);
      expect(currencies.find((c) => c.code === 'EUR')).toBeDefined();
      expect(currencies.find((c) => c.symbol === '€')).toBeDefined();
    });

    it('should get available timezones', () => {
      const timezones = service.getAvailableTimezones();

      expect(timezones.length).toBeGreaterThan(0);
      expect(timezones).toContain('Europe/Amsterdam');
    });
  });

  describe('Edge Cases', () => {
    it('should handle profile not found for updates', () => {
      expect(service.updateProfile(999, { firstName: 'Test' })).toBeNull();
      expect(service.updateNotificationPreferences(999, {})).toBeNull();
      expect(service.updatePrivacySettings(999, {})).toBeNull();
      expect(service.updateDisplayPreferences(999, {})).toBeNull();
      expect(service.updateSecuritySettings(999, {})).toBeNull();
      expect(service.updatePaymentPreferences(999, {})).toBeNull();
    });

    it('should handle device operations for non-existent user', () => {
      expect(service.addTrustedDevice(999, 'Test', 'mobile')).toBeNull();
      expect(service.removeTrustedDevice(999, 'device_1')).toBe(false);
    });

    it('should clear all data', () => {
      service.createProfile(userId, email, phoneNumber, displayName);
      service.clear();

      expect(service.getProfile(userId)).toBeUndefined();
    });

    it('should return empty array for non-existent user activity', () => {
      const logs = service.getActivityLog(999);
      expect(logs).toHaveLength(0);
    });

    it('should return empty array for non-existent linked accounts', () => {
      const accounts = service.getLinkedAccounts(999);
      expect(accounts).toHaveLength(0);
    });

    it('should handle quiet hours check without settings', () => {
      const inQuietHours = service.isInQuietHours(999);
      expect(inQuietHours).toBe(false);
    });

    it('should handle password expiry without expiry days set', () => {
      service.createProfile(userId, email, phoneNumber, displayName);
      const expired = service.isPasswordExpired(userId);
      expect(expired).toBe(false);
    });
  });
});

console.log('Test suite completed.');
