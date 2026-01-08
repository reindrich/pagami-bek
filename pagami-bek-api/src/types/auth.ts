import { z } from 'zod';

// Phone number validation (Aruba format)
export const phoneNumberSchema = z
  .string()
  .regex(/^\+297\d{7}$/, 'Phone number must be in format +297XXXXXXX');

// OTP schemas
export const requestOtpSchema = z.object({
  phoneNumber: phoneNumberSchema,
});

export const verifyOtpSchema = z.object({
  phoneNumber: phoneNumberSchema,
  code: z.string().length(6, 'OTP must be 6 digits').regex(/^\d{6}$/, 'OTP must contain only digits'),
});

// Registration schema
export const registerSchema = z.object({
  registrationToken: z.string().min(1, 'Registration token is required'),
  pin: z.string().length(4, 'PIN must be 4 digits').regex(/^\d{4}$/, 'PIN must contain only digits'),
  displayName: z.string().min(1, 'Display name is required').max(100, 'Display name too long'),
  language: z.enum(['pap', 'nl', 'en', 'es']).optional().default('pap'),
});

// Login schema
export const loginSchema = z.object({
  phoneNumber: phoneNumberSchema,
  pin: z.string().length(4, 'PIN must be 4 digits').regex(/^\d{4}$/, 'PIN must contain only digits'),
});

// Refresh token schema
export const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

// Logout schema
export const logoutSchema = z.object({
  allDevices: z.boolean().optional().default(false),
});

// Response types
export interface OtpRequestResponse {
  success: boolean;
  expiresIn: number;
  retryAfter: number;
}

export interface OtpVerifyResponse {
  isNewUser: boolean;
  registrationToken?: string;
  requiresPin?: boolean;
}

export interface AuthResponse {
  user: {
    id: string;
    phoneNumber: string;
    displayName: string | null;
    profilePhotoUrl: string | null;
    language: string;
  };
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface RefreshResponse {
  accessToken: string;
  expiresIn: number;
}

export interface LogoutResponse {
  success: boolean;
}

// Type exports
export type RequestOtpInput = z.infer<typeof requestOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;
export type LogoutInput = z.infer<typeof logoutSchema>;
