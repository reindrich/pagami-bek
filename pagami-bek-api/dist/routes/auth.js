"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRoutes = authRoutes;
const zod_1 = require("zod");
// Import services
const otpService_1 = __importDefault(require("../services/otpService"));
const tokenService_1 = __importDefault(require("../services/tokenService"));
const smsService_1 = __importDefault(require("../services/smsService"));
const redisService_1 = __importDefault(require("../services/redisService"));
const phoneValidation_1 = __importDefault(require("../utils/phoneValidation"));
// Import repositories
const userRepository_1 = __importDefault(require("../repositories/userRepository"));
const otpRepository_1 = __importDefault(require("../repositories/otpRepository"));
const sessionRepository_1 = __importDefault(require("../repositories/sessionRepository"));
const loginAttemptRepository_1 = __importDefault(require("../repositories/loginAttemptRepository"));
// Request schemas
const requestOtpSchema = zod_1.z.object({
    phoneNumber: zod_1.z.string().min(7).max(20),
});
const verifyOtpSchema = zod_1.z.object({
    phoneNumber: zod_1.z.string().min(7).max(20),
    code: zod_1.z.string().length(6),
});
const setPinSchema = zod_1.z.object({
    pin: zod_1.z.string().min(4).max(6),
});
const verifyPinSchema = zod_1.z.object({
    pin: zod_1.z.string().min(4).max(6),
});
const refreshTokenSchema = zod_1.z.object({
    refreshToken: zod_1.z.string(),
});
// Helper to extract client info
function getClientInfo(request) {
    return {
        ipAddress: request.ip,
        deviceInfo: request.headers['user-agent'] || undefined,
    };
}
async function authRoutes(fastify) {
    // GET /auth/status - Auth service status
    fastify.get('/status', async (request, reply) => {
        return reply.send({
            service: 'auth',
            status: 'available',
        });
    });
    // GET /auth/dev/otp/:phoneNumber - Dev-only: Get last OTP for testing
    if (process.env.NODE_ENV !== 'production') {
        fastify.get('/dev/otp/:phoneNumber', async (request, reply) => {
            const { phoneNumber } = request.params;
            const phoneResult = phoneValidation_1.default.validatePhoneNumber(phoneNumber);
            if (!phoneResult.valid) {
                return reply.status(400).send({ error: 'Invalid phone number' });
            }
            const otp = smsService_1.default.getDevOtp(phoneResult.formatted);
            if (!otp) {
                return reply.status(404).send({ error: 'No OTP found for this number' });
            }
            return reply.send({ phoneNumber: phoneResult.formatted, otp });
        });
    }
    // POST /auth/otp/request - Request OTP
    fastify.post('/otp/request', async (request, reply) => {
        const body = requestOtpSchema.parse(request.body);
        const clientInfo = getClientInfo(request);
        // Validate phone number
        const phoneResult = phoneValidation_1.default.validatePhoneNumber(body.phoneNumber);
        if (!phoneResult.valid) {
            return reply.status(400).send({
                success: false,
                error: phoneResult.error,
            });
        }
        const phoneNumber = phoneResult.formatted;
        // Check rate limit
        const rateLimit = await redisService_1.default.checkRateLimit('otp_request', phoneNumber);
        if (!rateLimit.allowed) {
            return reply.status(429).send({
                success: false,
                error: 'Too many OTP requests. Please try again later.',
                retryAfter: rateLimit.resetIn,
            });
        }
        // Generate and hash OTP
        const otpCode = otpService_1.default.generateOtp();
        const otpHash = await otpService_1.default.hashOtp(otpCode);
        const expiresAt = otpService_1.default.getOtpExpiryTime();
        // Store OTP in database
        await otpRepository_1.default.createOtp({
            phoneNumber,
            codeHash: otpHash,
            expiresAt,
        });
        // Increment rate limit
        await redisService_1.default.incrementRateLimit('otp_request', phoneNumber);
        // Send SMS (mock in development)
        const smsResult = await smsService_1.default.sendOtp(phoneNumber, otpCode);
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
            expiresIn: otpService_1.default.config.OTP_EXPIRY_MINUTES * 60,
        });
    });
    // POST /auth/otp/verify - Verify OTP
    fastify.post('/otp/verify', async (request, reply) => {
        const body = verifyOtpSchema.parse(request.body);
        const clientInfo = getClientInfo(request);
        // Validate phone number
        const phoneResult = phoneValidation_1.default.validatePhoneNumber(body.phoneNumber);
        if (!phoneResult.valid) {
            return reply.status(400).send({
                success: false,
                error: phoneResult.error,
            });
        }
        const phoneNumber = phoneResult.formatted;
        // Check rate limit
        const rateLimit = await redisService_1.default.checkRateLimit('otp_verify', phoneNumber);
        if (!rateLimit.allowed) {
            return reply.status(429).send({
                success: false,
                error: 'Too many verification attempts. Please try again later.',
                retryAfter: rateLimit.resetIn,
            });
        }
        // Find latest OTP
        const otp = await otpRepository_1.default.findLatestOtp(phoneNumber);
        if (!otp) {
            await redisService_1.default.incrementRateLimit('otp_verify', phoneNumber);
            return reply.status(400).send({
                success: false,
                error: 'No verification code found. Please request a new one.',
            });
        }
        // Check if expired
        if (otpService_1.default.isOtpExpired(otp.expires_at)) {
            return reply.status(400).send({
                success: false,
                error: 'Verification code has expired. Please request a new one.',
            });
        }
        // Check max attempts
        if (otpService_1.default.isMaxAttemptsExceeded(otp.attempts)) {
            return reply.status(400).send({
                success: false,
                error: 'Too many failed attempts. Please request a new code.',
            });
        }
        // Verify OTP
        const isValid = await otpService_1.default.verifyOtp(body.code, otp.code_hash);
        if (!isValid) {
            await otpRepository_1.default.incrementAttempts(otp.id);
            await redisService_1.default.incrementRateLimit('otp_verify', phoneNumber);
            const attemptsRemaining = otpService_1.default.config.OTP_MAX_ATTEMPTS - otp.attempts - 1;
            return reply.status(400).send({
                success: false,
                error: 'Invalid verification code',
                attemptsRemaining: Math.max(0, attemptsRemaining),
            });
        }
        // Mark OTP as verified
        await otpRepository_1.default.markVerified(otp.id);
        // Reset rate limit on success
        await redisService_1.default.resetRateLimit('otp_verify', phoneNumber);
        // Check if user exists
        let user = await userRepository_1.default.findUserByPhone(phoneNumber);
        const isNewUser = !user;
        if (isNewUser) {
            // Create new user
            user = await userRepository_1.default.createUser({ phoneNumber });
        }
        // Update user as phone verified
        await userRepository_1.default.updateUser(user.id, { phoneVerified: true });
        // Generate temporary token for PIN setup/verification
        const tempToken = otpService_1.default.generateSecureToken();
        await redisService_1.default.setTempData(`verified:${tempToken}`, {
            userId: user.id,
            phoneNumber,
            isNewUser,
        }, 300); // 5 minutes
        return reply.send({
            success: true,
            message: 'Phone verified successfully',
            isNewUser,
            tempToken,
            requiresPin: isNewUser || !user.pin_hash,
        });
    });
    // POST /auth/pin/set - Set PIN (for new users)
    fastify.post('/pin/set', async (request, reply) => {
        const body = setPinSchema.parse(request.body);
        const tempToken = request.headers['x-temp-token'];
        if (!tempToken) {
            return reply.status(401).send({
                success: false,
                error: 'Temporary token required',
            });
        }
        // Get verified session data
        const verifiedData = await redisService_1.default.getTempData(`verified:${tempToken}`);
        if (!verifiedData) {
            return reply.status(401).send({
                success: false,
                error: 'Session expired. Please verify your phone again.',
            });
        }
        // Validate PIN
        const pinValidation = otpService_1.default.validatePin(body.pin);
        if (!pinValidation.valid) {
            return reply.status(400).send({
                success: false,
                error: pinValidation.error,
            });
        }
        // Hash and store PIN
        const pinHash = await otpService_1.default.hashPin(body.pin);
        await userRepository_1.default.updateUser(verifiedData.userId, { pinHash });
        // Delete temp token
        await redisService_1.default.deleteTempData(`verified:${tempToken}`);
        // Create session and generate tokens
        const clientInfo = getClientInfo(request);
        const refreshTokenRaw = otpService_1.default.generateSecureToken();
        const refreshTokenHash = otpService_1.default.hashToken(refreshTokenRaw);
        const session = await sessionRepository_1.default.createSession({
            userId: verifiedData.userId,
            refreshTokenHash,
            deviceInfo: clientInfo.deviceInfo,
            ipAddress: clientInfo.ipAddress,
            expiresAt: tokenService_1.default.getRefreshTokenExpiry(),
        });
        const accessToken = tokenService_1.default.generateAccessToken(verifiedData.userId, session.id);
        const refreshToken = tokenService_1.default.generateRefreshToken(verifiedData.userId, session.id);
        // Update last login
        await userRepository_1.default.updateUser(verifiedData.userId, { lastLoginAt: new Date() });
        // Log successful login
        await loginAttemptRepository_1.default.createLoginAttempt({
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
    fastify.post('/pin/verify', async (request, reply) => {
        const body = verifyPinSchema.parse(request.body);
        const tempToken = request.headers['x-temp-token'];
        const clientInfo = getClientInfo(request);
        if (!tempToken) {
            return reply.status(401).send({
                success: false,
                error: 'Temporary token required',
            });
        }
        // Get verified session data
        const verifiedData = await redisService_1.default.getTempData(`verified:${tempToken}`);
        if (!verifiedData) {
            return reply.status(401).send({
                success: false,
                error: 'Session expired. Please verify your phone again.',
            });
        }
        // Check rate limit
        const rateLimit = await redisService_1.default.checkRateLimit('pin_verify', verifiedData.userId);
        if (!rateLimit.allowed) {
            return reply.status(429).send({
                success: false,
                error: 'Too many PIN attempts. Account temporarily locked.',
                retryAfter: rateLimit.resetIn,
            });
        }
        // Get user
        const user = await userRepository_1.default.findUserById(verifiedData.userId);
        if (!user || !user.pin_hash) {
            return reply.status(400).send({
                success: false,
                error: 'PIN not set. Please set your PIN first.',
            });
        }
        // Verify PIN
        const isValid = await otpService_1.default.verifyPin(body.pin, user.pin_hash);
        if (!isValid) {
            await redisService_1.default.incrementRateLimit('pin_verify', verifiedData.userId);
            // Log failed attempt
            await loginAttemptRepository_1.default.createLoginAttempt({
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
        await redisService_1.default.deleteTempData(`verified:${tempToken}`);
        // Reset rate limit on success
        await redisService_1.default.resetRateLimit('pin_verify', verifiedData.userId);
        // Create session and generate tokens
        const refreshTokenRaw = otpService_1.default.generateSecureToken();
        const refreshTokenHash = otpService_1.default.hashToken(refreshTokenRaw);
        const session = await sessionRepository_1.default.createSession({
            userId: verifiedData.userId,
            refreshTokenHash,
            deviceInfo: clientInfo.deviceInfo,
            ipAddress: clientInfo.ipAddress,
            expiresAt: tokenService_1.default.getRefreshTokenExpiry(),
        });
        const accessToken = tokenService_1.default.generateAccessToken(verifiedData.userId, session.id);
        const refreshToken = tokenService_1.default.generateRefreshToken(verifiedData.userId, session.id);
        // Update last login
        await userRepository_1.default.updateUser(verifiedData.userId, { lastLoginAt: new Date() });
        // Log successful login
        await loginAttemptRepository_1.default.createLoginAttempt({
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
    fastify.post('/token/refresh', async (request, reply) => {
        const body = refreshTokenSchema.parse(request.body);
        // Verify refresh token
        const payload = tokenService_1.default.verifyRefreshToken(body.refreshToken);
        if (!payload) {
            return reply.status(401).send({
                success: false,
                error: 'Invalid or expired refresh token',
            });
        }
        // Check if token is blacklisted
        const isBlacklisted = await redisService_1.default.isTokenBlacklisted(body.refreshToken);
        if (isBlacklisted) {
            return reply.status(401).send({
                success: false,
                error: 'Token has been revoked',
            });
        }
        // Find session
        const session = await sessionRepository_1.default.findSessionById(payload.sessionId);
        if (!session) {
            return reply.status(401).send({
                success: false,
                error: 'Session not found or expired',
            });
        }
        // Generate new access token
        const accessToken = tokenService_1.default.generateAccessToken(payload.userId, payload.sessionId);
        return reply.send({
            success: true,
            accessToken,
            expiresIn: 15 * 60,
        });
    });
    // POST /auth/logout - Logout (invalidate session)
    fastify.post('/logout', async (request, reply) => {
        const authHeader = request.headers.authorization;
        const body = request.body;
        if (!authHeader?.startsWith('Bearer ')) {
            return reply.status(401).send({
                success: false,
                error: 'Authorization required',
            });
        }
        const accessToken = authHeader.slice(7);
        const payload = tokenService_1.default.verifyAccessToken(accessToken);
        if (payload) {
            // Delete session
            await sessionRepository_1.default.deleteSession(payload.sessionId);
            // Blacklist refresh token if provided
            if (body.refreshToken) {
                await redisService_1.default.blacklistToken(body.refreshToken, tokenService_1.default.config.REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60);
            }
        }
        return reply.send({
            success: true,
            message: 'Logged out successfully',
        });
    });
}
//# sourceMappingURL=auth.js.map