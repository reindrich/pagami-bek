import { z } from 'zod';
export declare const phoneNumberSchema: z.ZodString;
export declare const requestOtpSchema: z.ZodObject<{
    phoneNumber: z.ZodString;
}, z.core.$strip>;
export declare const verifyOtpSchema: z.ZodObject<{
    phoneNumber: z.ZodString;
    code: z.ZodString;
}, z.core.$strip>;
export declare const registerSchema: z.ZodObject<{
    registrationToken: z.ZodString;
    pin: z.ZodString;
    displayName: z.ZodString;
    language: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        pap: "pap";
        nl: "nl";
        en: "en";
        es: "es";
    }>>>;
}, z.core.$strip>;
export declare const loginSchema: z.ZodObject<{
    phoneNumber: z.ZodString;
    pin: z.ZodString;
}, z.core.$strip>;
export declare const refreshSchema: z.ZodObject<{
    refreshToken: z.ZodString;
}, z.core.$strip>;
export declare const logoutSchema: z.ZodObject<{
    allDevices: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
}, z.core.$strip>;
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
export type RequestOtpInput = z.infer<typeof requestOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;
export type LogoutInput = z.infer<typeof logoutSchema>;
//# sourceMappingURL=auth.d.ts.map