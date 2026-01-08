"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createLoginAttempt = createLoginAttempt;
exports.countFailedAttempts = countFailedAttempts;
exports.countFailedAttemptsFromIp = countFailedAttemptsFromIp;
exports.getRecentAttempts = getRecentAttempts;
exports.deleteOldAttempts = deleteOldAttempts;
const database_1 = __importDefault(require("../services/database"));
// Create a login attempt record
async function createLoginAttempt(input) {
    const result = await database_1.default.query(`INSERT INTO login_attempts (user_id, phone_number, success, failure_reason, ip_address, device_info)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`, [
        input.userId || null,
        input.phoneNumber,
        input.success,
        input.failureReason || null,
        input.ipAddress || null,
        input.deviceInfo || null,
    ]);
    return result.rows[0];
}
// Count failed attempts for a user within time window
async function countFailedAttempts(userId, withinMinutes) {
    const result = await database_1.default.query(`SELECT COUNT(*) as count FROM login_attempts 
     WHERE user_id = $1 
       AND success = false 
       AND created_at > NOW() - INTERVAL '${withinMinutes} minutes'`, [userId]);
    return parseInt(result.rows[0].count, 10);
}
// Count failed attempts from an IP within time window
async function countFailedAttemptsFromIp(ipAddress, withinMinutes) {
    const result = await database_1.default.query(`SELECT COUNT(*) as count FROM login_attempts 
     WHERE ip_address = $1 
       AND success = false 
       AND created_at > NOW() - INTERVAL '${withinMinutes} minutes'`, [ipAddress]);
    return parseInt(result.rows[0].count, 10);
}
// Get recent login attempts for a user
async function getRecentAttempts(userId, limit = 10) {
    const result = await database_1.default.query(`SELECT * FROM login_attempts 
     WHERE user_id = $1 
     ORDER BY created_at DESC 
     LIMIT $2`, [userId, limit]);
    return result.rows;
}
// Delete old login attempts (cleanup job)
async function deleteOldAttempts(olderThanDays) {
    const result = await database_1.default.query(`DELETE FROM login_attempts WHERE created_at < NOW() - INTERVAL '${olderThanDays} days'`);
    return result.rowCount ?? 0;
}
exports.default = {
    createLoginAttempt,
    countFailedAttempts,
    countFailedAttemptsFromIp,
    getRecentAttempts,
    deleteOldAttempts,
};
//# sourceMappingURL=loginAttemptRepository.js.map