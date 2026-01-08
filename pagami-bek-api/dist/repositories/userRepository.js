"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createUser = createUser;
exports.findUserById = findUserById;
exports.findUserByPhone = findUserByPhone;
exports.updateUser = updateUser;
exports.deleteUser = deleteUser;
const database_1 = __importDefault(require("../services/database"));
// Create a new user
async function createUser(input) {
    const result = await database_1.default.query(`INSERT INTO users (phone_number, display_name, language)
     VALUES ($1, $2, $3)
     RETURNING *`, [input.phoneNumber, input.displayName || null, input.language || 'pap']);
    return result.rows[0];
}
// Find user by ID
async function findUserById(id) {
    const result = await database_1.default.query('SELECT * FROM users WHERE id = $1', [id]);
    return result.rows[0] || null;
}
// Find user by phone number
async function findUserByPhone(phoneNumber) {
    const result = await database_1.default.query('SELECT * FROM users WHERE phone_number = $1', [phoneNumber]);
    return result.rows[0] || null;
}
// Update user
async function updateUser(id, input) {
    const updates = [];
    const values = [];
    let paramIndex = 1;
    if (input.displayName !== undefined) {
        updates.push(`display_name = $${paramIndex++}`);
        values.push(input.displayName);
    }
    if (input.profilePhotoUrl !== undefined) {
        updates.push(`profile_photo_url = $${paramIndex++}`);
        values.push(input.profilePhotoUrl);
    }
    if (input.biometricsEnabled !== undefined) {
        updates.push(`biometrics_enabled = $${paramIndex++}`);
        values.push(input.biometricsEnabled);
    }
    if (input.language !== undefined) {
        updates.push(`language = $${paramIndex++}`);
        values.push(input.language);
    }
    if (input.pinHash !== undefined) {
        updates.push(`pin_hash = $${paramIndex++}`);
        values.push(input.pinHash);
    }
    if (input.phoneVerified !== undefined) {
        updates.push(`phone_verified = $${paramIndex++}`);
        values.push(input.phoneVerified);
    }
    if (input.lastLoginAt !== undefined) {
        updates.push(`last_login_at = $${paramIndex++}`);
        values.push(input.lastLoginAt);
    }
    if (updates.length === 0) {
        return findUserById(id);
    }
    updates.push(`updated_at = NOW()`);
    values.push(id);
    const result = await database_1.default.query(`UPDATE users SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`, values);
    return result.rows[0] || null;
}
// Delete user
async function deleteUser(id) {
    const result = await database_1.default.query('DELETE FROM users WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
}
exports.default = {
    createUser,
    findUserById,
    findUserByPhone,
    updateUser,
    deleteUser,
};
//# sourceMappingURL=userRepository.js.map