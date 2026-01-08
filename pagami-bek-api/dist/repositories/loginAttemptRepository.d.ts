export interface LoginAttempt {
    id: string;
    user_id: string | null;
    phone_number: string;
    success: boolean;
    failure_reason: string | null;
    ip_address: string | null;
    device_info: string | null;
    created_at: Date;
}
export interface CreateLoginAttemptInput {
    userId?: string;
    phoneNumber: string;
    success: boolean;
    failureReason?: string;
    ipAddress?: string;
    deviceInfo?: string;
}
export declare function createLoginAttempt(input: CreateLoginAttemptInput): Promise<LoginAttempt>;
export declare function countFailedAttempts(userId: string, withinMinutes: number): Promise<number>;
export declare function countFailedAttemptsFromIp(ipAddress: string, withinMinutes: number): Promise<number>;
export declare function getRecentAttempts(userId: string, limit?: number): Promise<LoginAttempt[]>;
export declare function deleteOldAttempts(olderThanDays: number): Promise<number>;
declare const _default: {
    createLoginAttempt: typeof createLoginAttempt;
    countFailedAttempts: typeof countFailedAttempts;
    countFailedAttemptsFromIp: typeof countFailedAttemptsFromIp;
    getRecentAttempts: typeof getRecentAttempts;
    deleteOldAttempts: typeof deleteOldAttempts;
};
export default _default;
//# sourceMappingURL=loginAttemptRepository.d.ts.map