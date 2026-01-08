import pool from '../services/database';
import crypto from 'crypto';

export interface PaymentRequest {
  id: string;
  creator_id: string;
  amount: number;
  currency: 'AWG' | 'USD';
  description: string | null;
  status: 'pending' | 'paid' | 'cancelled' | 'expired';
  share_code: string;
  is_bill_split: boolean;
  expires_at: Date;
  created_at: Date;
  updated_at: Date;
}

export interface CreatePaymentRequestInput {
  creatorId: string;
  amount: number;
  currency: 'AWG' | 'USD';
  description?: string;
  isBillSplit?: boolean;
  expiresInDays?: number;
}

// Generate URL-safe random code
function generateShareCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let result = '';
  const randomBytes = crypto.randomBytes(12);
  for (let i = 0; i < 12; i++) {
    result += chars[randomBytes[i] % chars.length];
  }
  return result;
}

export const paymentRequestRepository = {
  async create(input: CreatePaymentRequestInput): Promise<PaymentRequest> {
    const { creatorId, amount, currency, description, isBillSplit = false, expiresInDays = 30 } = input;
    
    const shareCode = generateShareCode();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiresInDays);

    const result = await pool.query<PaymentRequest>(
      `INSERT INTO payment_requests (creator_id, amount, currency, description, share_code, is_bill_split, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [creatorId, amount, currency, description || null, shareCode, isBillSplit, expiresAt]
    );
    return result.rows[0];
  },

  async findById(id: string): Promise<PaymentRequest | null> {
    const result = await pool.query<PaymentRequest>(
      'SELECT * FROM payment_requests WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  },

  async findByShareCode(shareCode: string): Promise<PaymentRequest | null> {
    const result = await pool.query<PaymentRequest>(
      'SELECT * FROM payment_requests WHERE share_code = $1',
      [shareCode]
    );
    return result.rows[0] || null;
  },

  async findByCreator(
    creatorId: string, 
    options: { status?: string; page?: number; limit?: number } = {}
  ): Promise<{ requests: PaymentRequest[]; total: number }> {
    const { status, page = 1, limit = 20 } = options;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM payment_requests WHERE creator_id = $1';
    let countQuery = 'SELECT COUNT(*) FROM payment_requests WHERE creator_id = $1';
    const params: any[] = [creatorId];

    if (status) {
      query += ' AND status = $2';
      countQuery += ' AND status = $2';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
    params.push(limit, offset);

    const [result, countResult] = await Promise.all([
      pool.query<PaymentRequest>(query, params),
      pool.query<{ count: string }>(countQuery, params.slice(0, status ? 2 : 1))
    ]);

    return {
      requests: result.rows,
      total: parseInt(countResult.rows[0].count)
    };
  },

  async findReceivedByUser(
    userId: string,
    phoneNumber: string,
    options: { status?: string; page?: number; limit?: number } = {}
  ): Promise<{ requests: (PaymentRequest & { participant_amount: number; participant_status: string })[]; total: number }> {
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
    const params: any[] = [userId, phoneNumber];

    if (status) {
      query += ' AND pp.status = $3';
      countQuery += ' AND pp.status = $3';
      params.push(status);
    }

    query += ' ORDER BY pr.created_at DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
    params.push(limit, offset);

    const [result, countResult] = await Promise.all([
      pool.query(query, params),
      pool.query<{ count: string }>(countQuery, params.slice(0, status ? 3 : 2))
    ]);

    return {
      requests: result.rows,
      total: parseInt(countResult.rows[0].count)
    };
  },

  async updateStatus(id: string, status: PaymentRequest['status']): Promise<PaymentRequest | null> {
    const result = await pool.query<PaymentRequest>(
      `UPDATE payment_requests SET status = $2, updated_at = NOW() WHERE id = $1 RETURNING *`,
      [id, status]
    );
    return result.rows[0] || null;
  },

  async updateDescription(id: string, description: string): Promise<PaymentRequest | null> {
    const result = await pool.query<PaymentRequest>(
      `UPDATE payment_requests SET description = $2, updated_at = NOW() WHERE id = $1 RETURNING *`,
      [id, description]
    );
    return result.rows[0] || null;
  },

  async expireOldRequests(): Promise<number> {
    const result = await pool.query(
      `UPDATE payment_requests 
       SET status = 'expired', updated_at = NOW() 
       WHERE status = 'pending' AND expires_at < NOW()`
    );
    return result.rowCount || 0;
  },

  async getStats(creatorId: string): Promise<{
    totalRequests: number;
    pendingAmount: number;
    paidAmount: number;
    pendingCount: number;
    paidCount: number;
  }> {
    const result = await pool.query<{
      total_requests: string;
      pending_amount: string | null;
      paid_amount: string | null;
      pending_count: string;
      paid_count: string;
    }>(
      `SELECT 
        COUNT(*) as total_requests,
        SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END) as pending_amount,
        SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) as paid_amount,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count,
        COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_count
       FROM payment_requests WHERE creator_id = $1`,
      [creatorId]
    );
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
