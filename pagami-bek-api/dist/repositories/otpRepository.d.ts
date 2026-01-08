export interface Otp {
    id: string;
    phone_number: string;
    code_hash: string;
    attempts: number;
    expires_at: Date;
    verified: boolean;
    created_at: Date;
}
export interface CreateOtpInput {
    phoneNumber: string;
    codeHash: string;
    expiresAt: Date;
}
export declare function createOtp(input: CreateOtpInput): Promise<Otp>;
export declare function findLatestOtp(phoneNumber: string): Promise<Otp | null>;
export declare function incrementAttempts(id: string): Promise<Otp | null>;
export declare function markVerified(id: string): Promise<Otp | null>;
export declare function deleteExpiredOtps(): Promise<number>;
export declare function countRecentOtps(phoneNumber: string, withinMinutes: number): Promise<number>;
declare const _default: {
    createOtp: typeof createOtp;
    findLatestOtp: typeof findLatestOtp;
    incrementAttempts: typeof incrementAttempts;
    markVerified: typeof markVerified;
    deleteExpiredOtps: typeof deleteExpiredOtps;
    countRecentOtps: typeof countRecentOtps;
};
export default _default;
//# sourceMappingURL=otpRepository.d.ts.map