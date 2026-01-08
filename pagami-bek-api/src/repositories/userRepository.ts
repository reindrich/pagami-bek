import db from '../services/database';

export interface User {
  id: string;
  phone_number: string;
  phone_verified: boolean;
  pin_hash: string | null;
  display_name: string | null;
  profile_photo_url: string | null;
  biometrics_enabled: boolean;
  language: string;
  created_at: Date;
  updated_at: Date;
  last_login_at: Date | null;
}

export interface CreateUserInput {
  phoneNumber: string;
  displayName?: string;
  language?: string;
}

export interface UpdateUserInput {
  displayName?: string;
  profilePhotoUrl?: string;
  biometricsEnabled?: boolean;
  language?: string;
  pinHash?: string;
  phoneVerified?: boolean;
  lastLoginAt?: Date;
}

// Create a new user
export async function createUser(input: CreateUserInput): Promise<User> {
  const result = await db.query<User>(
    `INSERT INTO users (phone_number, display_name, language)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [input.phoneNumber, input.displayName || null, input.language || 'pap']
  );
  return result.rows[0];
}

// Find user by ID
export async function findUserById(id: string): Promise<User | null> {
  const result = await db.query<User>(
    'SELECT * FROM users WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
}

// Find user by phone number
export async function findUserByPhone(phoneNumber: string): Promise<User | null> {
  const result = await db.query<User>(
    'SELECT * FROM users WHERE phone_number = $1',
    [phoneNumber]
  );
  return result.rows[0] || null;
}

// Update user
export async function updateUser(id: string, input: UpdateUserInput): Promise<User | null> {
  const updates: string[] = [];
  const values: any[] = [];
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

  const result = await db.query<User>(
    `UPDATE users SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
    values
  );
  return result.rows[0] || null;
}

// Delete user
export async function deleteUser(id: string): Promise<boolean> {
  const result = await db.query(
    'DELETE FROM users WHERE id = $1',
    [id]
  );
  return (result.rowCount ?? 0) > 0;
}

export default {
  createUser,
  findUserById,
  findUserByPhone,
  updateUser,
  deleteUser,
};
