"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSession = createSession;
exports.findSessionById = findSessionById;
exports.findSessionByRefreshToken = findSessionByRefreshToken;
exports.findUserSessions = findUserSessions;
exports.deleteSession = deleteSession;
exports.deleteUserSessions = deleteUserSessions;
exports.deleteExpiredSessions = deleteExpiredSessions;
exports.countUserSessions = countUserSessions;
const database_1 = __importDefault(require("../services/database"));
// Create a new session
async function createSession(input) {
    const result = await database_1.default.query(`INSERT INTO sessions (user_id, refresh_token_hash, device_info, ip_address, expires_at)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`, [input.userId, input.refreshTokenHash, input.deviceInfo || null, input.ipAddress || null, input.expiresAt]);
    return result.rows[0];
}
// Find session by ID
async function findSessionById(id) {
    const result = await database_1.default.query('SELECT * FROM sessions WHERE id = $1 AND expires_at > NOW()', [id]);
    return result.rows[0] || null;
}
// Find session by refresh token hash
async function findSessionByRefreshToken(refreshTokenHash) {
    const result = await database_1.default.query('SELECT * FROM sessions WHERE refresh_token_hash = $1 AND expires_at > NOW()', [refreshTokenHash]);
    return result.rows[0] || null;
}
// Find all active sessions for a user
async function findUserSessions(userId) {
    const result = await database_1.default.query('SELECT * FROM sessions WHERE user_id = $1 AND expires_at > NOW() ORDER BY created_at DESC', [userId]);
    return result.rows;
}
// Delete session (logout)
async function deleteSession(id) {
    const result = await database_1.default.query('DELETE FROM sessions WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
}
// Delete all sessions for a user (logout everywhere)
async function deleteUserSessions(userId) {
    const result = await database_1.default.query('DELETE FROM sessions WHERE user_id = $1', [userId]);
    return result.rowCount ?? 0;
}
// Delete expired sessions (cleanup job)
async function deleteExpiredSessions() {
    const result = await database_1.default.query('DELETE FROM sessions WHERE expires_at < NOW()');
    return result.rowCount ?? 0;
}
// Count active sessions for a user
async function countUserSessions(userId) {
    const result = await database_1.default.query('SELECT COUNT(*) as count FROM sessions WHERE user_id = $1 AND expires_at > NOW()', [userId]);
    return parseInt(result.rows[0].count, 10);
}
exports.default = {
    createSession,
    findSessionById,
    findSessionByRefreshToken,
    findUserSessions,
    deleteSession,
    deleteUserSessions,
    deleteExpiredSessions,
    countUserSessions,
};
//# sourceMappingURL=sessionRepository.js.map