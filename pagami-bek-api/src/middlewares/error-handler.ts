import { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { logger } from '../utils/logger';

export interface ApiError {
  error: string;
  message: string;
  statusCode: number;
  details?: unknown;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(code: string, message: string, statusCode: number = 400, details?: unknown) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export const errorHandler = (
  error: FastifyError | AppError | ZodError | Error,
  request: FastifyRequest,
  reply: FastifyReply
) => {
  logger.error({
    err: error,
    requestId: request.id,
    url: request.url,
    method: request.method,
  });

  // Handle Zod validation errors
  if (error instanceof ZodError) {
    return reply.status(400).send({
      error: 'VALIDATION_ERROR',
      message: 'Invalid request data',
      statusCode: 400,
      details: error.issues.map((e) => ({
        path: String(e.path.join('.')),
        message: e.message,
      })),
    } satisfies ApiError);
  }

  // Handle custom app errors
  if (error instanceof AppError) {
    return reply.status(error.statusCode).send({
      error: error.code,
      message: error.message,
      statusCode: error.statusCode,
      details: error.details,
    } satisfies ApiError);
  }

  // Handle Fastify errors (rate limiting, etc.)
  if ('statusCode' in error && typeof error.statusCode === 'number') {
    return reply.status(error.statusCode).send({
      error: error.code || 'ERROR',
      message: error.message,
      statusCode: error.statusCode,
    } satisfies ApiError);
  }

  // Handle unknown errors
  const isProduction = process.env.NODE_ENV === 'production';
  return reply.status(500).send({
    error: 'INTERNAL_ERROR',
    message: isProduction ? 'An unexpected error occurred' : error.message,
    statusCode: 500,
  } satisfies ApiError);
};

// Common error factories
export const Errors = {
  badRequest: (message: string, details?: unknown) => 
    new AppError('BAD_REQUEST', message, 400, details),
  
  unauthorized: (message: string = 'Unauthorized') => 
    new AppError('UNAUTHORIZED', message, 401),
  
  forbidden: (message: string = 'Forbidden') => 
    new AppError('FORBIDDEN', message, 403),
  
  notFound: (resource: string) => 
    new AppError('NOT_FOUND', `${resource} not found`, 404),
  
  conflict: (message: string) => 
    new AppError('CONFLICT', message, 409),
  
  tooManyRequests: (retryAfter: number) => 
    new AppError('TOO_MANY_REQUESTS', 'Too many requests', 429, { retryAfter }),
  
  internal: (message: string = 'Internal server error') => 
    new AppError('INTERNAL_ERROR', message, 500),

  // Auth-specific errors
  invalidOtp: (attemptsRemaining: number) => 
    new AppError('INVALID_OTP', 'Invalid verification code', 401, { attemptsRemaining }),
  
  otpExpired: () => 
    new AppError('OTP_EXPIRED', 'Verification code has expired', 401),
  
  accountLocked: (retryAfter: number) => 
    new AppError('ACCOUNT_LOCKED', 'Account temporarily locked', 423, { retryAfter }),
  
  invalidPin: (attemptsRemaining: number) => 
    new AppError('INVALID_PIN', 'Invalid PIN', 401, { attemptsRemaining }),
  
  weakPin: (reason: string) => 
    new AppError('WEAK_PIN', `PIN is too weak: ${reason}`, 400),
  
  invalidToken: () => 
    new AppError('INVALID_TOKEN', 'Invalid or expired token', 401),
  
  sessionExpired: () => 
    new AppError('SESSION_EXPIRED', 'Session has expired', 401),
};
