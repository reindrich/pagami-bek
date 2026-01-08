import api from './api';

export interface Contact {
  id: string;
  userId: string;
  contactUserId: string | null;
  phoneNumber: string;
  displayName: string | null;
  isFavorite: boolean;
  timesPaid: number;
  lastPaidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContactsResponse {
  contacts: Contact[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export interface BulkImportResult {
  imported: number;
  total: number;
  skipped: number;
}

export const contactsApi = {
  // Get all contacts
  getContacts: async (options?: { favorites?: boolean; limit?: number; offset?: number }): Promise<ContactsResponse> => {
    const params = new URLSearchParams();
    if (options?.favorites) params.append('favorites', 'true');
    if (options?.limit) params.append('limit', options.limit.toString());
    if (options?.offset) params.append('offset', options.offset.toString());
    
    const response = await api.get(`/contacts?${params.toString()}`);
    return response.data;
  },

  // Get frequent contacts
  getFrequent: async (limit: number = 5): Promise<{ contacts: Contact[] }> => {
    const response = await api.get(`/contacts/frequent?limit=${limit}`);
    return response.data;
  },

  // Search contacts
  search: async (query: string, limit: number = 10): Promise<{ contacts: Contact[] }> => {
    const response = await api.get(`/contacts/search?q=${encodeURIComponent(query)}&limit=${limit}`);
    return response.data;
  },

  // Create contact
  create: async (data: { phoneNumber: string; displayName?: string; isFavorite?: boolean }): Promise<Contact> => {
    const response = await api.post('/contacts', data);
    return response.data;
  },

  // Bulk import contacts
  bulkImport: async (contacts: Array<{ phoneNumber: string; displayName?: string }>): Promise<BulkImportResult> => {
    const response = await api.post('/contacts/bulk', { contacts });
    return response.data;
  },

  // Get contact by ID
  getContact: async (id: string): Promise<Contact> => {
    const response = await api.get(`/contacts/${id}`);
    return response.data;
  },

  // Update contact
  update: async (id: string, data: { displayName?: string; isFavorite?: boolean }): Promise<Contact> => {
    const response = await api.patch(`/contacts/${id}`, data);
    return response.data;
  },

  // Toggle favorite
  toggleFavorite: async (id: string): Promise<Contact> => {
    const response = await api.post(`/contacts/${id}/favorite`);
    return response.data;
  },

  // Delete contact
  delete: async (id: string): Promise<void> => {
    await api.delete(`/contacts/${id}`);
  },
};
