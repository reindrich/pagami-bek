"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createOtp = createOtp;
exports.findLatestOtp = findLatestOtp;
exports.incrementAttempts = incrementAttempts;
exports.markVerified = markVerified;
exports.deleteExpiredOtps = deleteExpiredOtps;
exports.countRecentOtps = countRecentOtps;
const database_1 = __importDefault(require("../services/database"));
// Create a new OTP
async function createOtp(input) {
    const result = await database_1.default.query(`INSERT INTO otps (phone_number, code_hash, expires_at)
     VALUES ($1, $2, $3)
     RETURNING *`, [input.phoneNumber, input.codeHash, input.expiresAt]);
    return result.rows[0];
}
// Find latest unexpired OTP for phone number
async function findLatestOtp(phoneNumber) {
    const result = await database_1.default.query(`SELECT * FROM otps 
     WHERE phone_number = $1 
       AND expires_at > NOW() 
       AND verified = false
     ORDER BY created_at DESC 
     LIMIT 1`, [phoneNumber]);
    return result.rows[0] || null;
}
// Increment OTP attempts
async function incrementAttempts(id) {
    const result = await database_1.default.query(`UPDATE otps SET attempts = attempts + 1 WHERE id = $1 RETURNING *`, [id]);
    return result.rows[0] || null;
}
// Mark OTP as verified
async function markVerified(id) {
    const result = await database_1.default.query(`UPDATE otps SET verified = true WHERE id = $1 RETURNING *`, [id]);
    return result.rows[0] || null;
}
// Delete expired OTPs (cleanup job)
async function deleteExpiredOtps() {
    const result = await database_1.default.query('DELETE FROM otps WHERE expires_at < NOW()');
    return result.rowCount ?? 0;
}
// Count recent OTPs for rate limiting
async function countRecentOtps(phoneNumber, withinMinutes) {
    const result = await database_1.default.query(`SELECT COUNT(*) as count FROM otps 
     WHERE phone_number = $1 
       AND created_at > NOW() - INTERVAL '${withinMinutes} minutes'`, [phoneNumber]);
    return parseInt(result.rows[0].count, 10);
}
exports.default = {
    createOtp,
    findLatestOtp,
    incrementAttempts,
    markVerified,
    deleteExpiredOtps,
    countRecentOtps,
};
//# sourceMappingURL=otpRepository.js.map