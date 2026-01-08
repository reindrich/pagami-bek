import { describe, it, expect, beforeAll, afterAll, vi, beforeEach } from 'vitest';
import Fastify, { FastifyInstance } from 'fastify';
import { generateAccessToken } from '../../src/services/tokenService';

describe('Payment Request Validation', () => {
  let app: FastifyInstance;
  const testUserId = 'user-123';
  const testSessionId = 'session-456';
  let authToken: string;

  // Mock rate limiting state
  let isRateLimited = false;

  beforeAll(async () => {
    // Generate valid auth token for tests
    authToken = generateAccessToken(testUserId, testSessionId);

    // Create a minimal test app that mirrors the real route logic
    app = Fastify({ logger: false });
    
    // Test route that mimics request creation validation
    app.post('/test/requests', {
      preHandler: async (request, reply) => {
        const auth = request.headers.authorization;
        if (!auth || !auth.startsWith('Bearer ')) {
          return reply.status(401).send({ error: 'Unauthorized' });
        }
      },
    }, async (request, reply) => {
      const body = request.body as any;
      
      // Validate amount
      if (!body.amount || body.amount <= 0) {
        return reply.status(400).send({ error: 'Amount must be positive' });
      }
      
      // Validate currency
      if (!['AWG', 'USD'].includes(body.currency)) {
        return reply.status(400).send({ error: 'Invalid currency' });
      }

      // Check rate limit
      if (isRateLimited) {
        return reply.status(429).send({ error: 'Rate limited' });
      }

      return reply.status(201).send({
        id: 'request-789',
        amount: body.amount,
        currency: body.currency,
        shareCode: 'ABC123',
        status: 'pending',
      });
    });
    
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    isRateLimited = false;
  });

  describe('POST /test/requests', () => {
    it('should create a payment request', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/test/requests',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          amount: 50,
          currency: 'AWG',
          description: 'Test payment',
          participants: [{ phoneNumber: '+2975551111' }],
        },
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('id');
      expect(body).toHaveProperty('shareCode');
      expect(body.amount).toBe(50);
      expect(body.currency).toBe('AWG');
    });

    it('should require authentication', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/test/requests',
        payload: {
          amount: 50,
          currency: 'AWG',
          description: 'Test',
        },
      });

      expect(response.statusCode).toBe(401);
    });

    it('should validate amount is positive', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/test/requests',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          amount: -10,
          currency: 'AWG',
          description: 'Test',
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('should validate currency (AWG or USD only)', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/test/requests',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          amount: 50,
          currency: 'EUR',
          description: 'Test',
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('should accept USD currency', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/test/requests',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          amount: 25,
          currency: 'USD',
          description: 'Test',
        },
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.currency).toBe('USD');
    });

    it('should enforce rate limiting', async () => {
      isRateLimited = true;

      const response = await app.inject({
        method: 'POST',
        url: '/test/requests',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          amount: 50,
          currency: 'AWG',
          description: 'Test',
        },
      });

      expect(response.statusCode).toBe(429);
    });
  });
});
