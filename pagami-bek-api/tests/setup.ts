import { vi, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';

// Mock environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5433/pagami_bek_test';
process.env.REDIS_URL = 'redis://localhost:6379';
process.env.TWILIO_ACCOUNT_SID = 'test_sid';
process.env.TWILIO_AUTH_TOKEN = 'test_token';
process.env.TWILIO_PHONE_NUMBER = '+12345678900';
process.env.APP_URL = 'https://pagami.aw';

// Global test utilities
beforeAll(async () => {
  console.log('Starting test suite...');
});

afterAll(async () => {
  console.log('Test suite completed.');
});

// Reset mocks between tests
beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});
