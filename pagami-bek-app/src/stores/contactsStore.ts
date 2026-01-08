import { create } from 'zustand';
import { contactsApi, Contact, ContactsResponse } from '../services/contactsApi';

interface ContactsState {
  // State
  contacts: Contact[];
  favorites: Contact[];
  frequent: Contact[];
  searchResults: Contact[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
  isLoading: boolean;
  isSearching: boolean;
  error: string | null;

  // Actions
  fetchContacts: (reset?: boolean) => Promise<void>;
  fetchFavorites: () => Promise<void>;
  fetchFrequent: () => Promise<void>;
  searchContacts: (query: string) => Promise<void>;
  clearSearch: () => void;
  addContact: (data: { phoneNumber: string; displayName?: string; isFavorite?: boolean }) => Promise<Contact | null>;
  updateContact: (id: string, data: { displayName?: string; isFavorite?: boolean }) => Promise<Contact | null>;
  toggleFavorite: (id: string) => Promise<boolean>;
  deleteContact: (id: string) => Promise<boolean>;
  importContacts: (contacts: Array<{ phoneNumber: string; displayName?: string }>) => Promise<{ imported: number; skipped: number }>;
  clearError: () => void;
}

export const useContactsStore = create<ContactsState>((set, get) => ({
  // Initial state
  contacts: [],
  favorites: [],
  frequent: [],
  searchResults: [],
  pagination: { total: 0, limit: 50, offset: 0, hasMore: false },
  isLoading: false,
  isSearching: false,
  error: null,

  // Fetch all contacts with pagination
  fetchContacts: async (reset = false) => {
    const { pagination, contacts: currentContacts, isLoading } = get();
    
    if (isLoading) return;
    if (!reset && !pagination.hasMore) return;

    set({ isLoading: true, error: null });

    try {
      const offset = reset ? 0 : pagination.offset + pagination.limit;
      const response = await contactsApi.getContacts({
        limit: pagination.limit,
        offset,
      });

      set({
        contacts: reset ? response.contacts : [...currentContacts, ...response.contacts],
        pagination: response.pagination,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to fetch contacts',
        isLoading: false,
      });
    }
  },

  // Fetch favorites only
  fetchFavorites: async () => {
    set({ isLoading: true, error: null });

    try {
      const response = await contactsApi.getContacts({ favorites: true });
      set({
        favorites: response.contacts,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to fetch favorites',
        isLoading: false,
      });
    }
  },

  // Fetch frequent contacts
  fetchFrequent: async () => {
    try {
      const response = await contactsApi.getFrequent(5);
      set({ frequent: response.contacts });
    } catch (error) {
      // Silent fail for frequent contacts
    }
  },

  // Search contacts
  searchContacts: async (query: string) => {
    if (query.length < 2) {
      set({ searchResults: [] });
      return;
    }

    set({ isSearching: true });

    try {
      const response = await contactsApi.search(query);
      set({
        searchResults: response.contacts,
        isSearching: false,
      });
    } catch (error) {
      set({ isSearching: false });
    }
  },

  // Clear search results
  clearSearch: () => {
    set({ searchResults: [] });
  },

  // Add new contact
  addContact: async (data) => {
    set({ isLoading: true, error: null });

    try {
      const contact = await contactsApi.create(data);
      
      set(state => ({
        contacts: [contact, ...state.contacts],
        favorites: contact.isFavorite ? [contact, ...state.favorites] : state.favorites,
        isLoading: false,
      }));

      return contact;
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to add contact',
        isLoading: false,
      });
      return null;
    }
  },

  // Update contact
  updateContact: async (id, data) => {
    try {
      const contact = await contactsApi.update(id, data);
      
      set(state => ({
        contacts: state.contacts.map(c => c.id === id ? contact : c),
        favorites: contact.isFavorite 
          ? [...state.favorites.filter(f => f.id !== id), contact]
          : state.favorites.filter(f => f.id !== id),
      }));

      return contact;
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Failed to update contact' });
      return null;
    }
  },

  // Toggle favorite
  toggleFavorite: async (id) => {
    try {
      const contact = await contactsApi.toggleFavorite(id);
      
      set(state => ({
        contacts: state.contacts.map(c => c.id === id ? contact : c),
        favorites: contact.isFavorite
          ? [...state.favorites, contact]
          : state.favorites.filter(f => f.id !== id),
      }));

      return true;
    } catch (error) {
      return false;
    }
  },

  // Delete contact
  deleteContact: async (id) => {
    try {
      await contactsApi.delete(id);
      
      set(state => ({
        contacts: state.contacts.filter(c => c.id !== id),
        favorites: state.favorites.filter(f => f.id !== id),
        frequent: state.frequent.filter(f => f.id !== id),
      }));

      return true;
    } catch (error) {
      return false;
    }
  },

  // Import contacts from phone
  importContacts: async (contacts) => {
    set({ isLoading: true, error: null });

    try {
      const result = await contactsApi.bulkImport(contacts);
      
      // Refresh contacts list after import
      const { fetchContacts } = get();
      await fetchContacts(true);

      set({ isLoading: false });
      return { imported: result.imported, skipped: result.skipped };
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to import contacts',
        isLoading: false,
      });
      return { imported: 0, skipped: contacts.length };
    }
  },

  // Clear error
  clearError: () => set({ error: null }),
}));
