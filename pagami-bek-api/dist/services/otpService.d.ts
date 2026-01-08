export declare function generateOtp(): string;
export declare function hashOtp(otp: string): Promise<string>;
export declare function verifyOtp(otp: string, hash: string): Promise<boolean>;
export declare function getOtpExpiryTime(): Date;
export declare function isOtpExpired(expiresAt: Date): boolean;
export declare function isMaxAttemptsExceeded(attempts: number): boolean;
export declare function hashPin(pin: string): Promise<string>;
export declare function verifyPin(pin: string, hash: string): Promise<boolean>;
export declare function validatePin(pin: string): {
    valid: boolean;
    error?: string;
};
export declare function generateSecureToken(length?: number): string;
export declare function hashToken(token: string): string;
export declare const config: {
    OTP_LENGTH: number;
    OTP_EXPIRY_MINUTES: number;
    OTP_MAX_ATTEMPTS: number;
    PIN_MIN_LENGTH: number;
    PIN_MAX_LENGTH: number;
};
declare const _default: {
    generateOtp: typeof generateOtp;
    hashOtp: typeof hashOtp;
    verifyOtp: typeof verifyOtp;
    getOtpExpiryTime: typeof getOtpExpiryTime;
    isOtpExpired: typeof isOtpExpired;
    isMaxAttemptsExceeded: typeof isMaxAttemptsExceeded;
    hashPin: typeof hashPin;
    verifyPin: typeof verifyPin;
    validatePin: typeof validatePin;
    generateSecureToken: typeof generateSecureToken;
    hashToken: typeof hashToken;
    config: {
        OTP_LENGTH: number;
        OTP_EXPIRY_MINUTES: number;
        OTP_MAX_ATTEMPTS: number;
        PIN_MIN_LENGTH: number;
        PIN_MAX_LENGTH: number;
    };
};
export default _default;
//# sourceMappingURL=otpService.d.ts.map