import { vi, beforeAll, afterAll, afterEach } from 'vitest';

// Mock environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-testing';
process.env.JWT_EXPIRES_IN = '1h';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';
process.env.OTP_EXPIRY_MINUTES = '5';
process.env.TWILIO_ACCOUNT_SID = 'test-sid';
process.env.TWILIO_AUTH_TOKEN = 'test-token';
process.env.TWILIO_PHONE_NUMBER = '+1234567890';

// Mock Twilio
vi.mock('twilio', () => ({
  default: vi.fn(() => ({
    messages: {
      create: vi.fn().mockResolvedValue({ sid: 'test-message-sid' }),
    },
  })),
}));

// Mock database
vi.mock('../src/services/database', () => ({
  default: {
    query: vi.fn(),
    checkHealth: vi.fn().mockResolvedValue(true),
    closePool: vi.fn(),
  },
}));

// Mock Redis
vi.mock('../src/services/redisService', () => ({
  default: {
    get: vi.fn(),
    set: vi.fn(),
    del: vi.fn(),
    setWithExpiry: vi.fn(),
    checkHealth: vi.fn().mockResolvedValue(true),
    closeRedis: vi.fn(),
  },
}));

// Global setup
beforeAll(() => {
  console.log('Starting test suite...');
});

afterAll(() => {
  console.log('Test suite completed.');
});

afterEach(() => {
  vi.clearAllMocks();
});
