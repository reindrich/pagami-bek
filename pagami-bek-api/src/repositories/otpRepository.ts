import db from '../services/database';

export interface Otp {
  id: string;
  phone_number: string;
  code_hash: string;
  attempts: number;
  expires_at: Date;
  verified: boolean;
  created_at: Date;
}

export interface CreateOtpInput {
  phoneNumber: string;
  codeHash: string;
  expiresAt: Date;
}

// Create a new OTP
export async function createOtp(input: CreateOtpInput): Promise<Otp> {
  const result = await db.query<Otp>(
    `INSERT INTO otps (phone_number, code_hash, expires_at)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [input.phoneNumber, input.codeHash, input.expiresAt]
  );
  return result.rows[0];
}

// Find latest unexpired OTP for phone number
export async function findLatestOtp(phoneNumber: string): Promise<Otp | null> {
  const result = await db.query<Otp>(
    `SELECT * FROM otps 
     WHERE phone_number = $1 
       AND expires_at > NOW() 
       AND verified = false
     ORDER BY created_at DESC 
     LIMIT 1`,
    [phoneNumber]
  );
  return result.rows[0] || null;
}

// Increment OTP attempts
export async function incrementAttempts(id: string): Promise<Otp | null> {
  const result = await db.query<Otp>(
    `UPDATE otps SET attempts = attempts + 1 WHERE id = $1 RETURNING *`,
    [id]
  );
  return result.rows[0] || null;
}

// Mark OTP as verified
export async function markVerified(id: string): Promise<Otp | null> {
  const result = await db.query<Otp>(
    `UPDATE otps SET verified = true WHERE id = $1 RETURNING *`,
    [id]
  );
  return result.rows[0] || null;
}

// Delete expired OTPs (cleanup job)
export async function deleteExpiredOtps(): Promise<number> {
  const result = await db.query(
    'DELETE FROM otps WHERE expires_at < NOW()'
  );
  return result.rowCount ?? 0;
}

// Count recent OTPs for rate limiting
export async function countRecentOtps(phoneNumber: string, withinMinutes: number): Promise<number> {
  const result = await db.query<{ count: string }>(
    `SELECT COUNT(*) as count FROM otps 
     WHERE phone_number = $1 
       AND created_at > NOW() - INTERVAL '${withinMinutes} minutes'`,
    [phoneNumber]
  );
  return parseInt(result.rows[0].count, 10);
}

export default {
  createOtp,
  findLatestOtp,
  incrementAttempts,
  markVerified,
  deleteExpiredOtps,
  countRecentOtps,
};
