import { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
export interface ApiError {
    error: string;
    message: string;
    statusCode: number;
    details?: unknown;
}
export declare class AppError extends Error {
    readonly statusCode: number;
    readonly code: string;
    readonly details?: unknown;
    constructor(code: string, message: string, statusCode?: number, details?: unknown);
}
export declare const errorHandler: (error: FastifyError | AppError | ZodError | Error, request: FastifyRequest, reply: FastifyReply) => FastifyReply<import("fastify").RouteGenericInterface, import("fastify").RawServerDefault, import("node:http").IncomingMessage, import("node:http").ServerResponse<import("node:http").IncomingMessage>, unknown, import("fastify").FastifySchema, import("fastify").FastifyTypeProviderDefault, unknown>;
export declare const Errors: {
    badRequest: (message: string, details?: unknown) => AppError;
    unauthorized: (message?: string) => AppError;
    forbidden: (message?: string) => AppError;
    notFound: (resource: string) => AppError;
    conflict: (message: string) => AppError;
    tooManyRequests: (retryAfter: number) => AppError;
    internal: (message?: string) => AppError;
    invalidOtp: (attemptsRemaining: number) => AppError;
    otpExpired: () => AppError;
    accountLocked: (retryAfter: number) => AppError;
    invalidPin: (attemptsRemaining: number) => AppError;
    weakPin: (reason: string) => AppError;
    invalidToken: () => AppError;
    sessionExpired: () => AppError;
};
//# sourceMappingURL=error-handler.d.ts.map