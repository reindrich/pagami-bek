import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';

// Import services
import otpService from '../services/otpService';
import tokenService from '../services/tokenService';
import smsService from '../services/smsService';
import redisService from '../services/redisService';
import phoneValidation from '../utils/phoneValidation';

// Import repositories
import userRepo from '../repositories/userRepository';
import otpRepo from '../repositories/otpRepository';
import sessionRepo from '../repositories/sessionRepository';
import loginAttemptRepo from '../repositories/loginAttemptRepository';

// Request schemas
const requestOtpSchema = z.object({
  phoneNumber: z.string().min(7).max(20),
});

const verifyOtpSchema = z.object({
  phoneNumber: z.string().min(7).max(20),
  code: z.string().length(6),
});

const setPinSchema = z.object({
  pin: z.string().min(4).max(6),
});

const verifyPinSchema = z.object({
  pin: z.string().min(4).max(6),
});

const refreshTokenSchema = z.object({
  refreshToken: z.string(),
});

// Helper to extract client info
function getClientInfo(request: FastifyRequest) {
  return {
    ipAddress: request.ip,
    deviceInfo: request.headers['user-agent'] || undefined,
  };
}

export async function authRoutes(fastify: FastifyInstance) {
  // GET /auth/status - Auth service status
  fastify.get('/status', async (request, reply) => {
    return reply.send({
      service: 'auth',
      status: 'available',
    });
  });

  // GET /auth/dev/otp/:phoneNumber - Dev-only: Get last OTP for testing
  if (process.env.NODE_ENV !== 'production') {
    fastify.get('/dev/otp/:phoneNumber', async (request: FastifyRequest, reply: FastifyReply) => {
      const { phoneNumber } = request.params as { phoneNumber: string };
      const phoneResult = phoneValidation.validatePhoneNumber(phoneNumber);
      if (!phoneResult.valid) {
        return reply.status(400).send({ error: 'Invalid phone number' });
      }
      const otp = smsService.getDevOtp(phoneResult.formatted!);
      if (!otp) {
        return reply.status(404).send({ error: 'No OTP found for this number' });
      }
      return reply.send({ phoneNumber: phoneResult.formatted, otp });
    });
  }

  // POST /auth/otp/request - Request OTP
  fastify.post('/otp/request', async (request: FastifyRequest, reply: FastifyReply) => {
    const body = requestOtpSchema.parse(request.body);
    const clientInfo = getClientInfo(request);
    
    // Validate phone number
    const phoneResult = phoneValidation.validatePhoneNumber(body.phoneNumber);
    if (!phoneResult.valid) {
      return reply.status(400).send({
        success: false,
        error: phoneResult.error,
      });
    }
    
    const phoneNumber = phoneResult.formatted!;
    
    // Check rate limit
    const rateLimit = await redisService.checkRateLimit('otp_request', phoneNumber);
    if (!rateLimit.allowed) {
      return reply.status(429).send({
        success: false,
        error: 'Too many OTP requests. Please try again later.',
        retryAfter: rateLimit.resetIn,
      });
    }
    
    // Generate and hash OTP
    const otpCode = otpService.generateOtp();
    const otpHash = await otpService.hashOtp(otpCode);
    const expiresAt = otpService.getOtpExpiryTime();
    
    // Store OTP in database
    await otpRepo.createOtp({
      phoneNumber,
      codeHash: otpHash,
      expiresAt,
    });
    
    // Increment rate limit
    await redisService.incrementRateLimit('otp_request', phoneNumber);
    
    // Send SMS (mock in development)
    const smsResult = await smsService.sendOtp(phoneNumber, otpCode);
    
    if (!smsResult.success) {
      fastify.log.error({ error: smsResult.error }, 'Failed to send OTP SMS');
      return reply.status(500).send({
        success: false,
        error: 'Failed to send verification code. Please try again.',
      });
    }
    
    return reply.send({
      success: true,
      message: 'Verification code sent',
      expiresIn: otpService.config.OTP_EXPIRY_MINUTES * 60,
    });
  });

  // POST /auth/otp/verify - Verify OTP
  fastify.post('/otp/verify', async (request: FastifyRequest, reply: FastifyReply) => {
    const body = verifyOtpSchema.parse(request.body);
    const clientInfo = getClientInfo(request);
    
    // Validate phone number
    const phoneResult = phoneValidation.validatePhoneNumber(body.phoneNumber);
    if (!phoneResult.valid) {
      return reply.status(400).send({
        success: false,
        error: phoneResult.error,
      });
    }
    
    const phoneNumber = phoneResult.formatted!;
    
    // Check rate limit
    const rateLimit = await redisService.checkRateLimit('otp_verify', phoneNumber);
    if (!rateLimit.allowed) {
      return reply.status(429).send({
        success: false,
        error: 'Too many verification attempts. Please try again later.',
        retryAfter: rateLimit.resetIn,
      });
    }
    
    // Find latest OTP
    const otp = await otpRepo.findLatestOtp(phoneNumber);
    
    if (!otp) {
      await redisService.incrementRateLimit('otp_verify', phoneNumber);
      return reply.status(400).send({
        success: false,
        error: 'No verification code found. Please request a new one.',
      });
    }
    
    // Check if expired
    if (otpService.isOtpExpired(otp.expires_at)) {
      return reply.status(400).send({
        success: false,
        error: 'Verification code has expired. Please request a new one.',
      });
    }
    
    // Check max attempts
    if (otpService.isMaxAttemptsExceeded(otp.attempts)) {
      return reply.status(400).send({
        success: false,
        error: 'Too many failed attempts. Please request a new code.',
      });
    }
    
    // Verify OTP
    const isValid = await otpService.verifyOtp(body.code, otp.code_hash);
    
    if (!isValid) {
      await otpRepo.incrementAttempts(otp.id);
      await redisService.incrementRateLimit('otp_verify', phoneNumber);
      
      const attemptsRemaining = otpService.config.OTP_MAX_ATTEMPTS - otp.attempts - 1;
      return reply.status(400).send({
        success: false,
        error: 'Invalid verification code',
        attemptsRemaining: Math.max(0, attemptsRemaining),
      });
    }
    
    // Mark OTP as verified
    await otpRepo.markVerified(otp.id);
    
    // Reset rate limit on success
    await redisService.resetRateLimit('otp_verify', phoneNumber);
    
    // Check if user exists
    let user = await userRepo.findUserByPhone(phoneNumber);
    const isNewUser = !user;
    
    if (isNewUser) {
      // Create new user
      user = await userRepo.createUser({ phoneNumber });
    }
    
    // Update user as phone verified
    await userRepo.updateUser(user!.id, { phoneVerified: true });
    
    // Generate temporary token for PIN setup/verification
    const tempToken = otpService.generateSecureToken();
    await redisService.setTempData(`verified:${tempToken}`, {
      userId: user!.id,
      phoneNumber,
      isNewUser,
    }, 300); // 5 minutes
    
    return reply.send({
      success: true,
      message: 'Phone verified successfully',
      isNewUser,
      tempToken,
      requiresPin: isNewUser || !user!.pin_hash,
    });
  });

  // POST /auth/pin/set - Set PIN (for new users)
  fastify.post('/pin/set', async (request: FastifyRequest, reply: FastifyReply) => {
    const body = setPinSchema.parse(request.body);
    const tempToken = request.headers['x-temp-token'] as string;
    
    if (!tempToken) {
      return reply.status(401).send({
        success: false,
        error: 'Temporary token required',
      });
    }
    
    // Get verified session data
    const verifiedData = await redisService.getTempData<{
      userId: string;
      phoneNumber: string;
      isNewUser: boolean;
    }>(`verified:${tempToken}`);
    
    if (!verifiedData) {
      return reply.status(401).send({
        success: false,
        error: 'Session expired. Please verify your phone again.',
      });
    }
    
    // Validate PIN
    const pinValidation = otpService.validatePin(body.pin);
    if (!pinValidation.valid) {
      return reply.status(400).send({
        success: false,
        error: pinValidation.error,
      });
    }
    
    // Hash and store PIN
    const pinHash = await otpService.hashPin(body.pin);
    await userRepo.updateUser(verifiedData.userId, { pinHash });
    
    // Delete temp token
    await redisService.deleteTempData(`verified:${tempToken}`);
    
    // Create session and generate tokens
    const clientInfo = getClientInfo(request);
    const refreshTokenRaw = otpService.generateSecureToken();
    const refreshTokenHash = otpService.hashToken(refreshTokenRaw);
    
    const session = await sessionRepo.createSession({
      userId: verifiedData.userId,
      refreshTokenHash,
      deviceInfo: clientInfo.deviceInfo,
      ipAddress: clientInfo.ipAddress,
      expiresAt: tokenService.getRefreshTokenExpiry(),
    });
    
    const accessToken = tokenService.generateAccessToken(verifiedData.userId, session.id);
    const refreshToken = tokenService.generateRefreshToken(verifiedData.userId, session.id);
    
    // Update last login
    await userRepo.updateUser(verifiedData.userId, { lastLoginAt: new Date() });
    
    // Log successful login
    await loginAttemptRepo.createLoginAttempt({
      userId: verifiedData.userId,
      phoneNumber: verifiedData.phoneNumber,
      success: true,
      ...clientInfo,
    });
    
    return reply.send({
      success: true,
      message: 'PIN set successfully',
      accessToken,
      refreshToken,
      expiresIn: 15 * 60, // 15 minutes
    });
  });

  // POST /auth/pin/verify - Verify PIN (for returning users)
  fastify.post('/pin/verify', async (request: FastifyRequest, reply: FastifyReply) => {
    const body = verifyPinSchema.parse(request.body);
    const tempToken = request.headers['x-temp-token'] as string;
    const clientInfo = getClientInfo(request);
    
    if (!tempToken) {
      return reply.status(401).send({
        success: false,
        error: 'Temporary token required',
      });
    }
    
    // Get verified session data
    const verifiedData = await redisService.getTempData<{
      userId: string;
      phoneNumber: string;
      isNewUser: boolean;
    }>(`verified:${tempToken}`);
    
    if (!verifiedData) {
      return reply.status(401).send({
        success: false,
        error: 'Session expired. Please verify your phone again.',
      });
    }
    
    // Check rate limit
    const rateLimit = await redisService.checkRateLimit('pin_verify', verifiedData.userId);
    if (!rateLimit.allowed) {
      return reply.status(429).send({
        success: false,
        error: 'Too many PIN attempts. Account temporarily locked.',
        retryAfter: rateLimit.resetIn,
      });
    }
    
    // Get user
    const user = await userRepo.findUserById(verifiedData.userId);
    if (!user || !user.pin_hash) {
      return reply.status(400).send({
        success: false,
        error: 'PIN not set. Please set your PIN first.',
      });
    }
    
    // Verify PIN
    const isValid = await otpService.verifyPin(body.pin, user.pin_hash);
    
    if (!isValid) {
      await redisService.incrementRateLimit('pin_verify', verifiedData.userId);
      
      // Log failed attempt
      await loginAttemptRepo.createLoginAttempt({
        userId: verifiedData.userId,
        phoneNumber: verifiedData.phoneNumber,
        success: false,
        failureReason: 'invalid_pin',
        ...clientInfo,
      });
      
      return reply.status(401).send({
        success: false,
        error: 'Invalid PIN',
        attemptsRemaining: rateLimit.remaining,
      });
    }
    
    // Delete temp token
    await redisService.deleteTempData(`verified:${tempToken}`);
    
    // Reset rate limit on success
    await redisService.resetRateLimit('pin_verify', verifiedData.userId);
    
    // Create session and generate tokens
    const refreshTokenRaw = otpService.generateSecureToken();
    const refreshTokenHash = otpService.hashToken(refreshTokenRaw);
    
    const session = await sessionRepo.createSession({
      userId: verifiedData.userId,
      refreshTokenHash,
      deviceInfo: clientInfo.deviceInfo,
      ipAddress: clientInfo.ipAddress,
      expiresAt: tokenService.getRefreshTokenExpiry(),
    });
    
    const accessToken = tokenService.generateAccessToken(verifiedData.userId, session.id);
    const refreshToken = tokenService.generateRefreshToken(verifiedData.userId, session.id);
    
    // Update last login
    await userRepo.updateUser(verifiedData.userId, { lastLoginAt: new Date() });
    
    // Log successful login
    await loginAttemptRepo.createLoginAttempt({
      userId: verifiedData.userId,
      phoneNumber: verifiedData.phoneNumber,
      success: true,
      ...clientInfo,
    });
    
    return reply.send({
      success: true,
      message: 'Login successful',
      accessToken,
      refreshToken,
      expiresIn: 15 * 60,
    });
  });

  // POST /auth/token/refresh - Refresh access token
  fastify.post('/token/refresh', async (request: FastifyRequest, reply: FastifyReply) => {
    const body = refreshTokenSchema.parse(request.body);
    
    // Verify refresh token
    const payload = tokenService.verifyRefreshToken(body.refreshToken);
    if (!payload) {
      return reply.status(401).send({
        success: false,
        error: 'Invalid or expired refresh token',
      });
    }
    
    // Check if token is blacklisted
    const isBlacklisted = await redisService.isTokenBlacklisted(body.refreshToken);
    if (isBlacklisted) {
      return reply.status(401).send({
        success: false,
        error: 'Token has been revoked',
      });
    }
    
    // Find session
    const session = await sessionRepo.findSessionById(payload.sessionId);
    if (!session) {
      return reply.status(401).send({
        success: false,
        error: 'Session not found or expired',
      });
    }
    
    // Generate new access token
    const accessToken = tokenService.generateAccessToken(payload.userId, payload.sessionId);
    
    return reply.send({
      success: true,
      accessToken,
      expiresIn: 15 * 60,
    });
  });

  // POST /auth/logout - Logout (invalidate session)
  fastify.post('/logout', async (request: FastifyRequest, reply: FastifyReply) => {
    const authHeader = request.headers.authorization;
    const body = request.body as { refreshToken?: string };
    
    if (!authHeader?.startsWith('Bearer ')) {
      return reply.status(401).send({
        success: false,
        error: 'Authorization required',
      });
    }
    
    const accessToken = authHeader.slice(7);
    const payload = tokenService.verifyAccessToken(accessToken);
    
    if (payload) {
      // Delete session
      await sessionRepo.deleteSession(payload.sessionId);
      
      // Blacklist refresh token if provided
      if (body.refreshToken) {
        await redisService.blacklistToken(
          body.refreshToken,
          tokenService.config.REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60
        );
      }
    }
    
    return reply.send({
      success: true,
      message: 'Logged out successfully',
    });
  });
}
