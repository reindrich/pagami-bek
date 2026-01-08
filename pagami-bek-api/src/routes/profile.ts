import { Router, Request, Response } from 'express';
import { profileSettingsService } from '../services/profileSettingsService';

const router = Router();

/**
 * Create a new profile
 * POST /profile
 */
router.post('/', (req: Request, res: Response) => {
  const { userId, email, phoneNumber, displayName } = req.body;

  if (!userId || !email || !phoneNumber || !displayName) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const profile = profileSettingsService.createProfile(userId, email, phoneNumber, displayName);
  res.status(201).json(profile);
});

/**
 * Get user profile
 * GET /profile/:userId
 */
router.get('/:userId', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const profile = profileSettingsService.getProfile(userId);

  if (!profile) {
    return res.status(404).json({ error: 'Profile not found' });
  }

  res.json(profile);
});

/**
 * Update user profile
 * PUT /profile/:userId
 */
router.put('/:userId', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const profile = profileSettingsService.updateProfile(userId, req.body);

  if (!profile) {
    return res.status(404).json({ error: 'Profile not found' });
  }

  res.json(profile);
});

/**
 * Update email
 * PUT /profile/:userId/email
 */
router.put('/:userId/email', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  const result = profileSettingsService.updateEmail(userId, email);
  if (!result.success) {
    return res.status(404).json({ error: 'Profile not found' });
  }

  res.json(result);
});

/**
 * Update phone number
 * PUT /profile/:userId/phone
 */
router.put('/:userId/phone', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const { phoneNumber } = req.body;

  if (!phoneNumber) {
    return res.status(400).json({ error: 'Phone number is required' });
  }

  const result = profileSettingsService.updatePhoneNumber(userId, phoneNumber);
  if (!result.success) {
    return res.status(404).json({ error: 'Profile not found' });
  }

  res.json(result);
});

/**
 * Verify email
 * POST /profile/:userId/verify-email
 */
router.post('/:userId/verify-email', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const verified = profileSettingsService.verifyEmail(userId);

  if (!verified) {
    return res.status(404).json({ error: 'Profile not found' });
  }

  res.json({ success: true });
});

/**
 * Get user settings
 * GET /profile/:userId/settings
 */
router.get('/:userId/settings', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const settings = profileSettingsService.getSettings(userId);

  if (!settings) {
    return res.status(404).json({ error: 'Settings not found' });
  }

  res.json(settings);
});

/**
 * Update notification preferences
 * PUT /profile/:userId/settings/notifications
 */
router.put('/:userId/settings/notifications', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const settings = profileSettingsService.updateNotificationPreferences(userId, req.body);

  if (!settings) {
    return res.status(404).json({ error: 'Settings not found' });
  }

  res.json(settings.notifications);
});

/**
 * Update privacy settings
 * PUT /profile/:userId/settings/privacy
 */
router.put('/:userId/settings/privacy', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const settings = profileSettingsService.updatePrivacySettings(userId, req.body);

  if (!settings) {
    return res.status(404).json({ error: 'Settings not found' });
  }

  res.json(settings.privacy);
});

/**
 * Update display preferences
 * PUT /profile/:userId/settings/display
 */
router.put('/:userId/settings/display', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const settings = profileSettingsService.updateDisplayPreferences(userId, req.body);

  if (!settings) {
    return res.status(404).json({ error: 'Settings not found' });
  }

  res.json(settings.display);
});

/**
 * Update security settings
 * PUT /profile/:userId/settings/security
 */
router.put('/:userId/settings/security', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const settings = profileSettingsService.updateSecuritySettings(userId, req.body);

  if (!settings) {
    return res.status(404).json({ error: 'Settings not found' });
  }

  res.json(settings.security);
});

/**
 * Enable two-factor authentication
 * POST /profile/:userId/settings/security/2fa/enable
 */
router.post('/:userId/settings/security/2fa/enable', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const { method } = req.body;

  if (!method || !['sms', 'authenticator', 'email'].includes(method)) {
    return res.status(400).json({ error: 'Valid method required (sms, authenticator, email)' });
  }

  const result = profileSettingsService.enableTwoFactor(userId, method);
  if (!result.success) {
    return res.status(404).json({ error: 'Settings not found' });
  }

  res.json(result);
});

/**
 * Disable two-factor authentication
 * POST /profile/:userId/settings/security/2fa/disable
 */
router.post('/:userId/settings/security/2fa/disable', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const success = profileSettingsService.disableTwoFactor(userId);

  if (!success) {
    return res.status(404).json({ error: 'Settings not found' });
  }

  res.json({ success: true });
});

/**
 * Update payment preferences
 * PUT /profile/:userId/settings/payment
 */
router.put('/:userId/settings/payment', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const settings = profileSettingsService.updatePaymentPreferences(userId, req.body);

  if (!settings) {
    return res.status(404).json({ error: 'Settings not found' });
  }

  res.json(settings.payment);
});

/**
 * Get trusted devices
 * GET /profile/:userId/devices
 */
router.get('/:userId/devices', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const devices = profileSettingsService.getTrustedDevices(userId);
  res.json(devices);
});

/**
 * Add trusted device
 * POST /profile/:userId/devices
 */
router.post('/:userId/devices', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const { name, type } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Device name is required' });
  }

  const device = profileSettingsService.addTrustedDevice(userId, name, type || 'unknown');
  if (!device) {
    return res.status(404).json({ error: 'Settings not found' });
  }

  res.status(201).json(device);
});

/**
 * Remove trusted device
 * DELETE /profile/:userId/devices/:deviceId
 */
router.delete('/:userId/devices/:deviceId', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const removed = profileSettingsService.removeTrustedDevice(userId, req.params.deviceId);

  if (!removed) {
    return res.status(404).json({ error: 'Device not found' });
  }

  res.json({ success: true });
});

/**
 * Get linked accounts
 * GET /profile/:userId/linked-accounts
 */
router.get('/:userId/linked-accounts', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const accounts = profileSettingsService.getLinkedAccounts(userId);
  res.json(accounts);
});

/**
 * Link an account
 * POST /profile/:userId/linked-accounts
 */
router.post('/:userId/linked-accounts', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const { provider, providerAccountId, email, displayName } = req.body;

  if (!provider || !providerAccountId) {
    return res.status(400).json({ error: 'Provider and providerAccountId are required' });
  }

  const account = profileSettingsService.linkAccount(userId, provider, providerAccountId, email, displayName);
  res.status(201).json(account);
});

/**
 * Unlink an account
 * DELETE /profile/:userId/linked-accounts/:accountId
 */
router.delete('/:userId/linked-accounts/:accountId', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const removed = profileSettingsService.unlinkAccount(userId, req.params.accountId);

  if (!removed) {
    return res.status(404).json({ error: 'Account not found' });
  }

  res.json({ success: true });
});

/**
 * Get activity log
 * GET /profile/:userId/activity
 */
router.get('/:userId/activity', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
  const logs = profileSettingsService.getActivityLog(userId, limit);
  res.json(logs);
});

/**
 * Export user data (GDPR)
 * POST /profile/:userId/export
 */
router.post('/:userId/export', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const { includeProfile, includeTransactions, includeContacts, includeMessages, format } = req.body;

  const data = profileSettingsService.exportUserData({
    userId,
    includeProfile: includeProfile !== false,
    includeTransactions: includeTransactions !== false,
    includeContacts: includeContacts !== false,
    includeMessages: includeMessages !== false,
    format: format || 'json',
  });

  res.json(data);
});

/**
 * Delete account (GDPR)
 * DELETE /profile/:userId
 */
router.delete('/:userId', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const deleted = profileSettingsService.deleteAccount(userId);

  if (!deleted) {
    return res.status(404).json({ error: 'Profile not found' });
  }

  res.json({ success: true });
});

/**
 * Change password
 * POST /profile/:userId/change-password
 */
router.post('/:userId/change-password', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const success = profileSettingsService.changePassword(userId);

  if (!success) {
    return res.status(404).json({ error: 'Settings not found' });
  }

  res.json({ success: true });
});

/**
 * Check password expiry
 * GET /profile/:userId/password-expired
 */
router.get('/:userId/password-expired', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const expired = profileSettingsService.isPasswordExpired(userId);
  res.json({ expired });
});

/**
 * Set quiet hours
 * PUT /profile/:userId/settings/notifications/quiet-hours
 */
router.put('/:userId/settings/notifications/quiet-hours', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const { enabled, start, end } = req.body;

  const success = profileSettingsService.setQuietHours(userId, enabled, start, end);
  if (!success) {
    return res.status(404).json({ error: 'Settings not found' });
  }

  res.json({ success: true });
});

/**
 * Check if in quiet hours
 * GET /profile/:userId/settings/notifications/in-quiet-hours
 */
router.get('/:userId/settings/notifications/in-quiet-hours', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const inQuietHours = profileSettingsService.isInQuietHours(userId);
  res.json({ inQuietHours });
});

/**
 * Get available languages
 * GET /profile/options/languages
 */
router.get('/options/languages', (_req: Request, res: Response) => {
  res.json(profileSettingsService.getAvailableLanguages());
});

/**
 * Get available currencies
 * GET /profile/options/currencies
 */
router.get('/options/currencies', (_req: Request, res: Response) => {
  res.json(profileSettingsService.getAvailableCurrencies());
});

/**
 * Get available timezones
 * GET /profile/options/timezones
 */
router.get('/options/timezones', (_req: Request, res: Response) => {
  res.json(profileSettingsService.getAvailableTimezones());
});

export default router;
