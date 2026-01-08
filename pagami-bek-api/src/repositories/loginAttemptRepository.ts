import db from '../services/database';

export interface LoginAttempt {
  id: string;
  user_id: string | null;
  phone_number: string;
  success: boolean;
  failure_reason: string | null;
  ip_address: string | null;
  device_info: string | null;
  created_at: Date;
}

export interface CreateLoginAttemptInput {
  userId?: string;
  phoneNumber: string;
  success: boolean;
  failureReason?: string;
  ipAddress?: string;
  deviceInfo?: string;
}

// Create a login attempt record
export async function createLoginAttempt(input: CreateLoginAttemptInput): Promise<LoginAttempt> {
  const result = await db.query<LoginAttempt>(
    `INSERT INTO login_attempts (user_id, phone_number, success, failure_reason, ip_address, device_info)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      input.userId || null,
      input.phoneNumber,
      input.success,
      input.failureReason || null,
      input.ipAddress || null,
      input.deviceInfo || null,
    ]
  );
  return result.rows[0];
}

// Count failed attempts for a user within time window
export async function countFailedAttempts(
  userId: string,
  withinMinutes: number
): Promise<number> {
  const result = await db.query<{ count: string }>(
    `SELECT COUNT(*) as count FROM login_attempts 
     WHERE user_id = $1 
       AND success = false 
       AND created_at > NOW() - INTERVAL '${withinMinutes} minutes'`,
    [userId]
  );
  return parseInt(result.rows[0].count, 10);
}

// Count failed attempts from an IP within time window
export async function countFailedAttemptsFromIp(
  ipAddress: string,
  withinMinutes: number
): Promise<number> {
  const result = await db.query<{ count: string }>(
    `SELECT COUNT(*) as count FROM login_attempts 
     WHERE ip_address = $1 
       AND success = false 
       AND created_at > NOW() - INTERVAL '${withinMinutes} minutes'`,
    [ipAddress]
  );
  return parseInt(result.rows[0].count, 10);
}

// Get recent login attempts for a user
export async function getRecentAttempts(userId: string, limit: number = 10): Promise<LoginAttempt[]> {
  const result = await db.query<LoginAttempt>(
    `SELECT * FROM login_attempts 
     WHERE user_id = $1 
     ORDER BY created_at DESC 
     LIMIT $2`,
    [userId, limit]
  );
  return result.rows;
}

// Delete old login attempts (cleanup job)
export async function deleteOldAttempts(olderThanDays: number): Promise<number> {
  const result = await db.query(
    `DELETE FROM login_attempts WHERE created_at < NOW() - INTERVAL '${olderThanDays} days'`
  );
  return result.rowCount ?? 0;
}

export default {
  createLoginAttempt,
  countFailedAttempts,
  countFailedAttemptsFromIp,
  getRecentAttempts,
  deleteOldAttempts,
};
