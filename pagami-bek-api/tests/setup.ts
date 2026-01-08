import { vi } from 'vitest';

// Mock environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.APP_SCHEME = 'pagami';
process.env.APP_STORE_URL = 'https://apps.apple.com/app/pagami-bek';
process.env.PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.pagamibek.app';
