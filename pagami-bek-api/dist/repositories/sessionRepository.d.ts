export interface Session {
    id: string;
    user_id: string;
    refresh_token_hash: string;
    device_info: string | null;
    ip_address: string | null;
    expires_at: Date;
    created_at: Date;
}
export interface CreateSessionInput {
    userId: string;
    refreshTokenHash: string;
    deviceInfo?: string;
    ipAddress?: string;
    expiresAt: Date;
}
export declare function createSession(input: CreateSessionInput): Promise<Session>;
export declare function findSessionById(id: string): Promise<Session | null>;
export declare function findSessionByRefreshToken(refreshTokenHash: string): Promise<Session | null>;
export declare function findUserSessions(userId: string): Promise<Session[]>;
export declare function deleteSession(id: string): Promise<boolean>;
export declare function deleteUserSessions(userId: string): Promise<number>;
export declare function deleteExpiredSessions(): Promise<number>;
export declare function countUserSessions(userId: string): Promise<number>;
declare const _default: {
    createSession: typeof createSession;
    findSessionById: typeof findSessionById;
    findSessionByRefreshToken: typeof findSessionByRefreshToken;
    findUserSessions: typeof findUserSessions;
    deleteSession: typeof deleteSession;
    deleteUserSessions: typeof deleteUserSessions;
    deleteExpiredSessions: typeof deleteExpiredSessions;
    countUserSessions: typeof countUserSessions;
};
export default _default;
//# sourceMappingURL=sessionRepository.d.ts.map