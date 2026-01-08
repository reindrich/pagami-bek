import db from '../services/database';

export interface Contact {
  id: string;
  userId: string;
  contactUserId: string | null;
  phoneNumber: string;
  displayName: string | null;
  isFavorite: boolean;
  timesPaid: number;
  lastPaidAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateContactInput {
  userId: string;
  phoneNumber: string;
  displayName?: string;
  isFavorite?: boolean;
}

export interface UpdateContactInput {
  displayName?: string;
  isFavorite?: boolean;
}

// Create or update contact
async function upsertContact(input: CreateContactInput): Promise<Contact> {
  const { userId, phoneNumber, displayName, isFavorite } = input;

  const result = await db.query(
    `INSERT INTO contacts (user_id, phone_number, display_name, is_favorite)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, phone_number) 
     DO UPDATE SET 
       display_name = COALESCE($3, contacts.display_name),
       is_favorite = COALESCE($4, contacts.is_favorite),
       updated_at = NOW()
     RETURNING *`,
    [userId, phoneNumber, displayName || null, isFavorite || false]
  );

  return mapContact(result.rows[0]);
}

// Get all contacts for a user
async function findByUser(
  userId: string,
  options: { favoritesOnly?: boolean; limit?: number; offset?: number } = {}
): Promise<{ contacts: Contact[]; total: number }> {
  const { favoritesOnly = false, limit = 50, offset = 0 } = options;

  let whereClause = 'WHERE user_id = $1';
  const params: any[] = [userId];

  if (favoritesOnly) {
    whereClause += ' AND is_favorite = true';
  }

  // Get contacts
  const contactsResult = await db.query(
    `SELECT * FROM contacts 
     ${whereClause}
     ORDER BY is_favorite DESC, times_paid DESC, display_name ASC NULLS LAST
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  // Get total count
  const countResult = await db.query(
    `SELECT COUNT(*) as count FROM contacts ${whereClause}`,
    params
  );

  return {
    contacts: contactsResult.rows.map(mapContact),
    total: parseInt(countResult.rows[0].count),
  };
}

// Find frequent contacts (top N by times_paid)
async function findFrequent(userId: string, limit: number = 5): Promise<Contact[]> {
  const result = await db.query(
    `SELECT * FROM contacts 
     WHERE user_id = $1 AND times_paid > 0
     ORDER BY times_paid DESC, last_paid_at DESC
     LIMIT $2`,
    [userId, limit]
  );

  return result.rows.map(mapContact);
}

// Find contact by ID
async function findById(contactId: string, userId: string): Promise<Contact | null> {
  const result = await db.query(
    `SELECT * FROM contacts WHERE id = $1 AND user_id = $2`,
    [contactId, userId]
  );

  return result.rows[0] ? mapContact(result.rows[0]) : null;
}

// Find contact by phone number
async function findByPhone(userId: string, phoneNumber: string): Promise<Contact | null> {
  const result = await db.query(
    `SELECT * FROM contacts WHERE user_id = $1 AND phone_number = $2`,
    [userId, phoneNumber]
  );

  return result.rows[0] ? mapContact(result.rows[0]) : null;
}

// Update contact
async function update(contactId: string, userId: string, input: UpdateContactInput): Promise<Contact | null> {
  const updates: string[] = [];
  const params: any[] = [];
  let paramCount = 0;

  if (input.displayName !== undefined) {
    paramCount++;
    updates.push(`display_name = $${paramCount}`);
    params.push(input.displayName);
  }

  if (input.isFavorite !== undefined) {
    paramCount++;
    updates.push(`is_favorite = $${paramCount}`);
    params.push(input.isFavorite);
  }

  if (updates.length === 0) {
    return findById(contactId, userId);
  }

  params.push(contactId, userId);

  const result = await db.query(
    `UPDATE contacts 
     SET ${updates.join(', ')}
     WHERE id = $${paramCount + 1} AND user_id = $${paramCount + 2}
     RETURNING *`,
    params
  );

  return result.rows[0] ? mapContact(result.rows[0]) : null;
}

// Toggle favorite status
async function toggleFavorite(contactId: string, userId: string): Promise<Contact | null> {
  const result = await db.query(
    `UPDATE contacts 
     SET is_favorite = NOT is_favorite
     WHERE id = $1 AND user_id = $2
     RETURNING *`,
    [contactId, userId]
  );

  return result.rows[0] ? mapContact(result.rows[0]) : null;
}

// Delete contact
async function remove(contactId: string, userId: string): Promise<boolean> {
  const result = await db.query(
    `DELETE FROM contacts WHERE id = $1 AND user_id = $2`,
    [contactId, userId]
  );

  return result.rowCount !== null && result.rowCount > 0;
}

// Search contacts
async function search(userId: string, query: string, limit: number = 10): Promise<Contact[]> {
  const searchPattern = `%${query}%`;
  
  const result = await db.query(
    `SELECT * FROM contacts 
     WHERE user_id = $1 
       AND (phone_number ILIKE $2 OR display_name ILIKE $2)
     ORDER BY is_favorite DESC, times_paid DESC
     LIMIT $3`,
    [userId, searchPattern, limit]
  );

  return result.rows.map(mapContact);
}

// Link contact to registered user
async function linkToUser(contactId: string, contactUserId: string): Promise<void> {
  await db.query(
    `UPDATE contacts SET contact_user_id = $1 WHERE id = $2`,
    [contactUserId, contactId]
  );
}

// Bulk create contacts (for importing)
async function bulkCreate(userId: string, contacts: { phoneNumber: string; displayName?: string }[]): Promise<number> {
  if (contacts.length === 0) return 0;

  const values = contacts.map((c, i) => 
    `($1, $${i * 2 + 2}, $${i * 2 + 3})`
  ).join(', ');

  const params: any[] = [userId];
  contacts.forEach(c => {
    params.push(c.phoneNumber, c.displayName || null);
  });

  const result = await db.query(
    `INSERT INTO contacts (user_id, phone_number, display_name)
     VALUES ${values}
     ON CONFLICT (user_id, phone_number) DO NOTHING`,
    params
  );

  return result.rowCount || 0;
}

// Map database row to Contact object
function mapContact(row: any): Contact {
  return {
    id: row.id,
    userId: row.user_id,
    contactUserId: row.contact_user_id,
    phoneNumber: row.phone_number,
    displayName: row.display_name,
    isFavorite: row.is_favorite,
    timesPaid: row.times_paid,
    lastPaidAt: row.last_paid_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export default {
  upsertContact,
  findByUser,
  findFrequent,
  findById,
  findByPhone,
  update,
  toggleFavorite,
  remove,
  search,
  linkToUser,
  bulkCreate,
};
