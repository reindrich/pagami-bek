"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Errors = exports.errorHandler = exports.AppError = void 0;
const zod_1 = require("zod");
const logger_1 = require("../utils/logger");
class AppError extends Error {
    statusCode;
    code;
    details;
    constructor(code, message, statusCode = 400, details) {
        super(message);
        this.code = code;
        this.statusCode = statusCode;
        this.details = details;
        Object.setPrototypeOf(this, AppError.prototype);
    }
}
exports.AppError = AppError;
const errorHandler = (error, request, reply) => {
    logger_1.logger.error({
        err: error,
        requestId: request.id,
        url: request.url,
        method: request.method,
    });
    // Handle Zod validation errors
    if (error instanceof zod_1.ZodError) {
        return reply.status(400).send({
            error: 'VALIDATION_ERROR',
            message: 'Invalid request data',
            statusCode: 400,
            details: error.issues.map((e) => ({
                path: String(e.path.join('.')),
                message: e.message,
            })),
        });
    }
    // Handle custom app errors
    if (error instanceof AppError) {
        return reply.status(error.statusCode).send({
            error: error.code,
            message: error.message,
            statusCode: error.statusCode,
            details: error.details,
        });
    }
    // Handle Fastify errors (rate limiting, etc.)
    if ('statusCode' in error && typeof error.statusCode === 'number') {
        return reply.status(error.statusCode).send({
            error: error.code || 'ERROR',
            message: error.message,
            statusCode: error.statusCode,
        });
    }
    // Handle unknown errors
    const isProduction = process.env.NODE_ENV === 'production';
    return reply.status(500).send({
        error: 'INTERNAL_ERROR',
        message: isProduction ? 'An unexpected error occurred' : error.message,
        statusCode: 500,
    });
};
exports.errorHandler = errorHandler;
// Common error factories
exports.Errors = {
    badRequest: (message, details) => new AppError('BAD_REQUEST', message, 400, details),
    unauthorized: (message = 'Unauthorized') => new AppError('UNAUTHORIZED', message, 401),
    forbidden: (message = 'Forbidden') => new AppError('FORBIDDEN', message, 403),
    notFound: (resource) => new AppError('NOT_FOUND', `${resource} not found`, 404),
    conflict: (message) => new AppError('CONFLICT', message, 409),
    tooManyRequests: (retryAfter) => new AppError('TOO_MANY_REQUESTS', 'Too many requests', 429, { retryAfter }),
    internal: (message = 'Internal server error') => new AppError('INTERNAL_ERROR', message, 500),
    // Auth-specific errors
    invalidOtp: (attemptsRemaining) => new AppError('INVALID_OTP', 'Invalid verification code', 401, { attemptsRemaining }),
    otpExpired: () => new AppError('OTP_EXPIRED', 'Verification code has expired', 401),
    accountLocked: (retryAfter) => new AppError('ACCOUNT_LOCKED', 'Account temporarily locked', 423, { retryAfter }),
    invalidPin: (attemptsRemaining) => new AppError('INVALID_PIN', 'Invalid PIN', 401, { attemptsRemaining }),
    weakPin: (reason) => new AppError('WEAK_PIN', `PIN is too weak: ${reason}`, 400),
    invalidToken: () => new AppError('INVALID_TOKEN', 'Invalid or expired token', 401),
    sessionExpired: () => new AppError('SESSION_EXPIRED', 'Session has expired', 401),
};
//# sourceMappingURL=error-handler.js.map