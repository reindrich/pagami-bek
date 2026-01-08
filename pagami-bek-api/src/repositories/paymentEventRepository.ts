import pool from '../services/database';

export interface PaymentEvent {
  id: string;
  request_id: string;
  participant_id: string | null;
  event_type: string;
  metadata: Record<string, any> | null;
  created_at: Date;
}

export type EventType = 
  | 'created'
  | 'shared'
  | 'viewed'
  | 'reminded'
  | 'paid'
  | 'cancelled'
  | 'expired';

export interface CreateEventInput {
  requestId: string;
  participantId?: string;
  eventType: EventType;
  metadata?: Record<string, any>;
}

export const paymentEventRepository = {
  async create(input: CreateEventInput): Promise<PaymentEvent> {
    const { requestId, participantId, eventType, metadata } = input;
    
    const result = await pool.query<PaymentEvent>(
      `INSERT INTO payment_events (request_id, participant_id, event_type, metadata)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [requestId, participantId || null, eventType, metadata ? JSON.stringify(metadata) : null]
    );
    return result.rows[0];
  },

  async findByRequestId(requestId: string): Promise<PaymentEvent[]> {
    const result = await pool.query<PaymentEvent>(
      'SELECT * FROM payment_events WHERE request_id = $1 ORDER BY created_at DESC',
      [requestId]
    );
    return result.rows;
  },

  async findLatestByType(requestId: string, eventType: EventType): Promise<PaymentEvent | null> {
    const result = await pool.query<PaymentEvent>(
      `SELECT * FROM payment_events 
       WHERE request_id = $1 AND event_type = $2 
       ORDER BY created_at DESC LIMIT 1`,
      [requestId, eventType]
    );
    return result.rows[0] || null;
  },

  async getTimeline(requestId: string): Promise<PaymentEvent[]> {
    const result = await pool.query<PaymentEvent>(
      `SELECT pe.*, pp.phone_number as participant_phone
       FROM payment_events pe
       LEFT JOIN payment_participants pp ON pe.participant_id = pp.id
       WHERE pe.request_id = $1
       ORDER BY pe.created_at ASC`,
      [requestId]
    );
    return result.rows;
  }
};
