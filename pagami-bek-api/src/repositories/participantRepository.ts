import pool from '../services/database';

export interface PaymentParticipant {
  id: string;
  request_id: string;
  user_id: string | null;
  phone_number: string;
  amount: number;
  status: 'pending' | 'paid' | 'declined';
  paid_at: Date | null;
  reminder_sent_at: Date | null;
  reminder_count: number;
  created_at: Date;
  updated_at: Date;
}

export interface CreateParticipantInput {
  requestId: string;
  userId?: string;
  phoneNumber: string;
  amount: number;
}

export const participantRepository = {
  async create(input: CreateParticipantInput): Promise<PaymentParticipant> {
    const { requestId, userId, phoneNumber, amount } = input;
    
    const result = await pool.query<PaymentParticipant>(
      `INSERT INTO payment_participants (request_id, user_id, phone_number, amount)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [requestId, userId || null, phoneNumber, amount]
    );
    return result.rows[0];
  },

  async createMany(inputs: CreateParticipantInput[]): Promise<PaymentParticipant[]> {
    if (inputs.length === 0) return [];

    const values: any[] = [];
    const placeholders: string[] = [];
    
    inputs.forEach((input, index) => {
      const offset = index * 4;
      placeholders.push(`($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4})`);
      values.push(input.requestId, input.userId || null, input.phoneNumber, input.amount);
    });

    const result = await pool.query<PaymentParticipant>(
      `INSERT INTO payment_participants (request_id, user_id, phone_number, amount)
       VALUES ${placeholders.join(', ')}
       RETURNING *`,
      values
    );
    return result.rows;
  },

  async findById(id: string): Promise<PaymentParticipant | null> {
    const result = await pool.query<PaymentParticipant>(
      'SELECT * FROM payment_participants WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  },

  async findByRequestId(requestId: string): Promise<PaymentParticipant[]> {
    const result = await pool.query<PaymentParticipant>(
      'SELECT * FROM payment_participants WHERE request_id = $1 ORDER BY created_at',
      [requestId]
    );
    return result.rows;
  },

  async findByPhoneNumber(phoneNumber: string): Promise<PaymentParticipant[]> {
    const result = await pool.query<PaymentParticipant>(
      `SELECT * FROM payment_participants WHERE phone_number = $1 ORDER BY created_at DESC`,
      [phoneNumber]
    );
    return result.rows;
  },

  async findByUserId(userId: string): Promise<PaymentParticipant[]> {
    const result = await pool.query<PaymentParticipant>(
      `SELECT * FROM payment_participants WHERE user_id = $1 ORDER BY created_at DESC`,
      [userId]
    );
    return result.rows;
  },

  async updateStatus(id: string, status: PaymentParticipant['status']): Promise<PaymentParticipant | null> {
    const paidAt = status === 'paid' ? 'NOW()' : 'NULL';
    const result = await pool.query<PaymentParticipant>(
      `UPDATE payment_participants 
       SET status = $2, paid_at = ${status === 'paid' ? 'NOW()' : 'NULL'}, updated_at = NOW() 
       WHERE id = $1 
       RETURNING *`,
      [id, status]
    );
    return result.rows[0] || null;
  },

  async markAsPaid(id: string): Promise<PaymentParticipant | null> {
    const result = await pool.query<PaymentParticipant>(
      `UPDATE payment_participants 
       SET status = 'paid', paid_at = NOW(), updated_at = NOW() 
       WHERE id = $1 
       RETURNING *`,
      [id]
    );
    return result.rows[0] || null;
  },

  async updateReminderSent(id: string): Promise<PaymentParticipant | null> {
    const result = await pool.query<PaymentParticipant>(
      `UPDATE payment_participants 
       SET reminder_sent_at = NOW(), reminder_count = reminder_count + 1, updated_at = NOW() 
       WHERE id = $1 
       RETURNING *`,
      [id]
    );
    return result.rows[0] || null;
  },

  async linkUserToParticipant(phoneNumber: string, userId: string): Promise<number> {
    const result = await pool.query(
      `UPDATE payment_participants 
       SET user_id = $2, updated_at = NOW() 
       WHERE phone_number = $1 AND user_id IS NULL`,
      [phoneNumber, userId]
    );
    return result.rowCount || 0;
  },

  async countByRequestStatus(requestId: string): Promise<{
    total: number;
    pending: number;
    paid: number;
    declined: number;
  }> {
    const result = await pool.query<{
      total: string;
      pending: string;
      paid: string;
      declined: string;
    }>(
      `SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
        COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid,
        COUNT(CASE WHEN status = 'declined' THEN 1 END) as declined
       FROM payment_participants WHERE request_id = $1`,
      [requestId]
    );
    const row = result.rows[0];
    return {
      total: parseInt(row.total),
      pending: parseInt(row.pending),
      paid: parseInt(row.paid),
      declined: parseInt(row.declined)
    };
  },

  async canSendReminder(id: string): Promise<boolean> {
    const result = await pool.query<{ can_send: boolean }>(
      `SELECT 
        (reminder_sent_at IS NULL OR reminder_sent_at < NOW() - INTERVAL '24 hours') as can_send
       FROM payment_participants WHERE id = $1`,
      [id]
    );
    return result.rows[0]?.can_send ?? false;
  }
};
