import { Platform } from 'react-native';

// API Configuration
const DEV_API_URL = Platform.select({
  ios: 'http://localhost:3000',
  android: 'http://10.0.2.2:3000', // Android emulator localhost
  default: 'http://localhost:3000',
});

export const API_URL = process.env.EXPO_PUBLIC_API_URL || DEV_API_URL;

// App Configuration
export const APP_CONFIG = {
  name: 'Pagami-Bek',
  version: '1.0.0',
  defaultLanguage: 'pap', // Papiamento
  supportedLanguages: ['pap', 'nl', 'en', 'es'],
  currency: {
    primary: 'AWG',
    secondary: 'USD',
  },
  otp: {
    length: 6,
    expiryMinutes: 5,
    maxAttempts: 3,
  },
  pin: {
    minLength: 4,
    maxLength: 6,
  },
};

// Theme colors
export const COLORS = {
  primary: '#007AFF',
  secondary: '#5856D6',
  success: '#34C759',
  warning: '#FF9500',
  error: '#FF3B30',
  background: '#F2F2F7',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  text: '#000000',
  textSecondary: '#3C3C43',
  textTertiary: '#8E8E93',
  border: '#E5E5EA',
};
