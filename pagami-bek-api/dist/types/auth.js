"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logoutSchema = exports.refreshSchema = exports.loginSchema = exports.registerSchema = exports.verifyOtpSchema = exports.requestOtpSchema = exports.phoneNumberSchema = void 0;
const zod_1 = require("zod");
// Phone number validation (Aruba format)
exports.phoneNumberSchema = zod_1.z
    .string()
    .regex(/^\+297\d{7}$/, 'Phone number must be in format +297XXXXXXX');
// OTP schemas
exports.requestOtpSchema = zod_1.z.object({
    phoneNumber: exports.phoneNumberSchema,
});
exports.verifyOtpSchema = zod_1.z.object({
    phoneNumber: exports.phoneNumberSchema,
    code: zod_1.z.string().length(6, 'OTP must be 6 digits').regex(/^\d{6}$/, 'OTP must contain only digits'),
});
// Registration schema
exports.registerSchema = zod_1.z.object({
    registrationToken: zod_1.z.string().min(1, 'Registration token is required'),
    pin: zod_1.z.string().length(4, 'PIN must be 4 digits').regex(/^\d{4}$/, 'PIN must contain only digits'),
    displayName: zod_1.z.string().min(1, 'Display name is required').max(100, 'Display name too long'),
    language: zod_1.z.enum(['pap', 'nl', 'en', 'es']).optional().default('pap'),
});
// Login schema
exports.loginSchema = zod_1.z.object({
    phoneNumber: exports.phoneNumberSchema,
    pin: zod_1.z.string().length(4, 'PIN must be 4 digits').regex(/^\d{4}$/, 'PIN must contain only digits'),
});
// Refresh token schema
exports.refreshSchema = zod_1.z.object({
    refreshToken: zod_1.z.string().min(1, 'Refresh token is required'),
});
// Logout schema
exports.logoutSchema = zod_1.z.object({
    allDevices: zod_1.z.boolean().optional().default(false),
});
//# sourceMappingURL=auth.js.map