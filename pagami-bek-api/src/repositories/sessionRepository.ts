import db from '../services/database';

export interface Session {
  id: string;
  user_id: string;
  refresh_token_hash: string;
  device_info: string | null;
  ip_address: string | null;
  expires_at: Date;
  created_at: Date;
}

export interface CreateSessionInput {
  userId: string;
  refreshTokenHash: string;
  deviceInfo?: string;
  ipAddress?: string;
  expiresAt: Date;
}

// Create a new session
export async function createSession(input: CreateSessionInput): Promise<Session> {
  const result = await db.query<Session>(
    `INSERT INTO sessions (user_id, refresh_token_hash, device_info, ip_address, expires_at)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [input.userId, input.refreshTokenHash, input.deviceInfo || null, input.ipAddress || null, input.expiresAt]
  );
  return result.rows[0];
}

// Find session by ID
export async function findSessionById(id: string): Promise<Session | null> {
  const result = await db.query<Session>(
    'SELECT * FROM sessions WHERE id = $1 AND expires_at > NOW()',
    [id]
  );
  return result.rows[0] || null;
}

// Find session by refresh token hash
export async function findSessionByRefreshToken(refreshTokenHash: string): Promise<Session | null> {
  const result = await db.query<Session>(
    'SELECT * FROM sessions WHERE refresh_token_hash = $1 AND expires_at > NOW()',
    [refreshTokenHash]
  );
  return result.rows[0] || null;
}

// Find all active sessions for a user
export async function findUserSessions(userId: string): Promise<Session[]> {
  const result = await db.query<Session>(
    'SELECT * FROM sessions WHERE user_id = $1 AND expires_at > NOW() ORDER BY created_at DESC',
    [userId]
  );
  return result.rows;
}

// Delete session (logout)
export async function deleteSession(id: string): Promise<boolean> {
  const result = await db.query(
    'DELETE FROM sessions WHERE id = $1',
    [id]
  );
  return (result.rowCount ?? 0) > 0;
}

// Delete all sessions for a user (logout everywhere)
export async function deleteUserSessions(userId: string): Promise<number> {
  const result = await db.query(
    'DELETE FROM sessions WHERE user_id = $1',
    [userId]
  );
  return result.rowCount ?? 0;
}

// Delete expired sessions (cleanup job)
export async function deleteExpiredSessions(): Promise<number> {
  const result = await db.query(
    'DELETE FROM sessions WHERE expires_at < NOW()'
  );
  return result.rowCount ?? 0;
}

// Count active sessions for a user
export async function countUserSessions(userId: string): Promise<number> {
  const result = await db.query<{ count: string }>(
    'SELECT COUNT(*) as count FROM sessions WHERE user_id = $1 AND expires_at > NOW()',
    [userId]
  );
  return parseInt(result.rows[0].count, 10);
}

export default {
  createSession,
  findSessionById,
  findSessionByRefreshToken,
  findUserSessions,
  deleteSession,
  deleteUserSessions,
  deleteExpiredSessions,
  countUserSessions,
};
