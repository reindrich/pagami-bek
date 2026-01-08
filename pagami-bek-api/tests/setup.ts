import { vi, beforeAll, afterAll, afterEach } from 'vitest';

// Mock environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-testing';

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

beforeAll(() => {
  console.log('Starting test suite...');
});

afterAll(() => {
  console.log('Test suite completed.');
});

afterEach(() => {
  vi.clearAllMocks();
});
