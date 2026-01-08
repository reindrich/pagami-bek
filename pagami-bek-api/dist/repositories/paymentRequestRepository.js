"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentRequestRepository = void 0;
const database_1 = __importDefault(require("../services/database"));
const crypto_1 = __importDefault(require("crypto"));
// Generate URL-safe random code
function generateShareCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let result = '';
    const randomBytes = crypto_1.default.randomBytes(12);
    for (let i = 0; i < 12; i++) {
        result += chars[randomBytes[i] % chars.length];
    }
    return result;
}
exports.paymentRequestRepository = {
    async create(input) {
        const { creatorId, amount, currency, description, isBillSplit = false, expiresInDays = 30 } = input;
        const shareCode = generateShareCode();
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + expiresInDays);
        const result = await database_1.default.query(`INSERT INTO payment_requests (creator_id, amount, currency, description, share_code, is_bill_split, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`, [creatorId, amount, currency, description || null, shareCode, isBillSplit, expiresAt]);
        return result.rows[0];
    },
    async findById(id) {
        const result = await database_1.default.query('SELECT * FROM payment_requests WHERE id = $1', [id]);
        return result.rows[0] || null;
    },
    async findByShareCode(shareCode) {
        const result = await database_1.default.query('SELECT * FROM payment_requests WHERE share_code = $1', [shareCode]);
        return result.rows[0] || null;
    },
    async findByCreator(creatorId, options = {}) {
        const { status, page = 1, limit = 20 } = options;
        const offset = (page - 1) * limit;
        let query = 'SELECT * FROM payment_requests WHERE creator_id = $1';
        let countQuery = 'SELECT COUNT(*) FROM payment_requests WHERE creator_id = $1';
        const params = [creatorId];
        if (status) {
            query += ' AND status = $2';
            countQuery += ' AND status = $2';
            params.push(status);
        }
        query += ' ORDER BY created_at DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
        params.push(limit, offset);
        const [result, countResult] = await Promise.all([
            database_1.default.query(query, params),
            database_1.default.query(countQuery, params.slice(0, status ? 2 : 1))
        ]);
        return {
            requests: result.rows,
            total: parseInt(countResult.rows[0].count)
        };
    },
    async findReceivedByUser(userId, phoneNumber, options = {}) {
        const { status, page = 1, limit = 20 } = options;
        const offset = (page - 1) * limit;
        let query = `
      SELECT pr.*, pp.amount as participant_amount, pp.status as participant_status
      FROM payment_requests pr
      JOIN payment_participants pp ON pr.id = pp.request_id
      WHERE (pp.user_id = $1 OR pp.phone_number = $2)
        AND pr.creator_id != $1
    `;
        let countQuery = `
      SELECT COUNT(*) 
      FROM payment_requests pr
      JOIN payment_participants pp ON pr.id = pp.request_id
      WHERE (pp.user_id = $1 OR pp.phone_number = $2)
        AND pr.creator_id != $1
    `;
        const params = [userId, phoneNumber];
        if (status) {
            query += ' AND pp.status = $3';
            countQuery += ' AND pp.status = $3';
            params.push(status);
        }
        query += ' ORDER BY pr.created_at DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
        params.push(limit, offset);
        const [result, countResult] = await Promise.all([
            database_1.default.query(query, params),
            database_1.default.query(countQuery, params.slice(0, status ? 3 : 2))
        ]);
        return {
            requests: result.rows,
            total: parseInt(countResult.rows[0].count)
        };
    },
    async updateStatus(id, status) {
        const result = await database_1.default.query(`UPDATE payment_requests SET status = $2, updated_at = NOW() WHERE id = $1 RETURNING *`, [id, status]);
        return result.rows[0] || null;
    },
    async updateDescription(id, description) {
        const result = await database_1.default.query(`UPDATE payment_requests SET description = $2, updated_at = NOW() WHERE id = $1 RETURNING *`, [id, description]);
        return result.rows[0] || null;
    },
    async expireOldRequests() {
        const result = await database_1.default.query(`UPDATE payment_requests 
       SET status = 'expired', updated_at = NOW() 
       WHERE status = 'pending' AND expires_at < NOW()`);
        return result.rowCount || 0;
    },
    async getStats(creatorId) {
        const result = await database_1.default.query(`SELECT 
        COUNT(*) as total_requests,
        SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END) as pending_amount,
        SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) as paid_amount,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count,
        COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_count
       FROM payment_requests WHERE creator_id = $1`, [creatorId]);
        const row = result.rows[0];
        return {
            totalRequests: parseInt(row.total_requests),
            pendingAmount: parseFloat(row.pending_amount || '0'),
            paidAmount: parseFloat(row.paid_amount || '0'),
            pendingCount: parseInt(row.pending_count),
            paidCount: parseInt(row.paid_count)
        };
    }
};
//# sourceMappingURL=paymentRequestRepository.js.map