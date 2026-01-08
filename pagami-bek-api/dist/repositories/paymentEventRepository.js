"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentEventRepository = void 0;
const database_1 = __importDefault(require("../services/database"));
exports.paymentEventRepository = {
    async create(input) {
        const { requestId, participantId, eventType, metadata } = input;
        const result = await database_1.default.query(`INSERT INTO payment_events (request_id, participant_id, event_type, metadata)
       VALUES ($1, $2, $3, $4)
       RETURNING *`, [requestId, participantId || null, eventType, metadata ? JSON.stringify(metadata) : null]);
        return result.rows[0];
    },
    async findByRequestId(requestId) {
        const result = await database_1.default.query('SELECT * FROM payment_events WHERE request_id = $1 ORDER BY created_at DESC', [requestId]);
        return result.rows;
    },
    async findLatestByType(requestId, eventType) {
        const result = await database_1.default.query(`SELECT * FROM payment_events 
       WHERE request_id = $1 AND event_type = $2 
       ORDER BY created_at DESC LIMIT 1`, [requestId, eventType]);
        return result.rows[0] || null;
    },
    async getTimeline(requestId) {
        const result = await database_1.default.query(`SELECT pe.*, pp.phone_number as participant_phone
       FROM payment_events pe
       LEFT JOIN payment_participants pp ON pe.participant_id = pp.id
       WHERE pe.request_id = $1
       ORDER BY pe.created_at ASC`, [requestId]);
        return result.rows;
    }
};
//# sourceMappingURL=paymentEventRepository.js.map