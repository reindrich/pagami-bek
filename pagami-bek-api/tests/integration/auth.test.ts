import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import Fastify, { FastifyInstance } from 'fastify';

describe('Auth Flow Validation', () => {
  let app: FastifyInstance;
  let storedOTPs: Map<string, string>;
  let rateLimits: Map<string, number>;

  beforeAll(async () => {
    storedOTPs = new Map();
    rateLimits = new Map();

    app = Fastify({ logger: false });
    
    // Mock OTP request endpoint
    app.post('/auth/request-otp', async (request, reply) => {
      const { phoneNumber } = request.body as any;
      
      // Validate phone format
      if (!phoneNumber || typeof phoneNumber !== 'string') {
        return reply.status(400).send({ error: 'Phone number is required' });
      }
      
      // Simple validation: must be at least 7 digits
      const cleaned = phoneNumber.replace(/[\s\-\(\)\+]/g, '');
      if (!/^\d{7,15}$/.test(cleaned)) {
        return reply.status(400).send({ error: 'Invalid phone number format' });
      }
      
      // Check rate limit
      const count = rateLimits.get(phoneNumber) || 0;
      if (count >= 3) {
        return reply.status(429).send({ error: 'Too many requests' });
      }
      rateLimits.set(phoneNumber, count + 1);
      
      // Store OTP
      const otp = '123456';
      storedOTPs.set(phoneNumber, otp);
      
      return reply.send({ message: 'OTP sent successfully' });
    });
    
    // Mock OTP verify endpoint
    app.post('/auth/verify-otp', async (request, reply) => {
      const { phoneNumber, otp } = request.body as any;
      
      // Validate inputs
      if (!phoneNumber || !otp) {
        return reply.status(400).send({ error: 'Phone number and OTP are required' });
      }
      
      // Validate OTP format
      if (!/^\d{6}$/.test(otp)) {
        return reply.status(400).send({ error: 'OTP must be 6 digits' });
      }
      
      // Verify OTP
      const storedOtp = storedOTPs.get(phoneNumber);
      if (!storedOtp || storedOtp !== otp) {
        return reply.status(401).send({ error: 'Invalid OTP' });
      }
      
      // Clear OTP
      storedOTPs.delete(phoneNumber);
      
      return reply.send({
        accessToken: 'mock-access-token',
        refreshToken: 'mock-refresh-token',
        user: {
          id: 'user-123',
          phoneNumber,
        },
      });
    });
    
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    storedOTPs.clear();
    rateLimits.clear();
  });

  describe('POST /auth/request-otp', () => {
    it('should request OTP for valid Aruba phone number', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/request-otp',
        payload: { phoneNumber: '+2975921234' },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toContain('OTP sent');
    });

    it('should accept local Aruba format', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/request-otp',
        payload: { phoneNumber: '5921234' },
      });

      expect(response.statusCode).toBe(200);
    });

    it('should reject invalid phone numbers', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/request-otp',
        payload: { phoneNumber: 'abc' },
      });

      expect(response.statusCode).toBe(400);
    });

    it('should enforce rate limiting after 3 attempts', async () => {
      const phone = '+2975921234';
      
      // First 3 should succeed
      for (let i = 0; i < 3; i++) {
        await app.inject({
          method: 'POST',
          url: '/auth/request-otp',
          payload: { phoneNumber: phone },
        });
      }
      
      // 4th should fail
      const response = await app.inject({
        method: 'POST',
        url: '/auth/request-otp',
        payload: { phoneNumber: phone },
      });

      expect(response.statusCode).toBe(429);
    });
  });

  describe('POST /auth/verify-otp', () => {
    it('should verify valid OTP', async () => {
      const phone = '+2975921234';
      
      // Request OTP first
      await app.inject({
        method: 'POST',
        url: '/auth/request-otp',
        payload: { phoneNumber: phone },
      });
      
      // Verify
      const response = await app.inject({
        method: 'POST',
        url: '/auth/verify-otp',
        payload: { phoneNumber: phone, otp: '123456' },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('accessToken');
      expect(body).toHaveProperty('refreshToken');
      expect(body).toHaveProperty('user');
    });

    it('should reject invalid OTP', async () => {
      const phone = '+2975921234';
      
      // Request OTP first
      await app.inject({
        method: 'POST',
        url: '/auth/request-otp',
        payload: { phoneNumber: phone },
      });
      
      // Try wrong OTP
      const response = await app.inject({
        method: 'POST',
        url: '/auth/verify-otp',
        payload: { phoneNumber: phone, otp: '000000' },
      });

      expect(response.statusCode).toBe(401);
    });

    it('should validate OTP format (6 digits)', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/verify-otp',
        payload: { phoneNumber: '+2975921234', otp: '12345' }, // Only 5 digits
      });

      expect(response.statusCode).toBe(400);
    });

    it('should reject OTP for non-requested phone', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/verify-otp',
        payload: { phoneNumber: '+2975921234', otp: '123456' },
      });

      expect(response.statusCode).toBe(401);
    });
  });
});
