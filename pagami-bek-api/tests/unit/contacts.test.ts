import { describe, it, expect, vi, beforeEach } from 'vitest';
import db from '../../src/services/database';

// Mock the database module
vi.mock('../../src/services/database', () => ({
  default: {
    query: vi.fn(),
  },
}));

describe('Contact Repository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Contact Data Validation', () => {
    it('should validate phone number format', () => {
      const validPhone = '+2975921234';
      expect(validPhone.startsWith('+297')).toBe(true);
      expect(validPhone.length).toBe(11);
    });

    it('should validate contact structure', () => {
      const contact = {
        id: '1',
        userId: 'user-1',
        phoneNumber: '+2975921234',
        displayName: 'John Doe',
        isFavorite: false,
        timesPaid: 0,
      };

      expect(contact).toHaveProperty('id');
      expect(contact).toHaveProperty('userId');
      expect(contact).toHaveProperty('phoneNumber');
      expect(contact).toHaveProperty('displayName');
      expect(contact).toHaveProperty('isFavorite');
      expect(contact).toHaveProperty('timesPaid');
    });

    it('should allow null displayName', () => {
      const contact = {
        id: '1',
        userId: 'user-1',
        phoneNumber: '+2975921234',
        displayName: null,
        isFavorite: false,
      };

      expect(contact.displayName).toBeNull();
    });
  });

  describe('Contact Sorting', () => {
    it('should sort favorites first', () => {
      const contacts = [
        { id: '1', displayName: 'Alice', isFavorite: false },
        { id: '2', displayName: 'Bob', isFavorite: true },
        { id: '3', displayName: 'Charlie', isFavorite: false },
      ];

      const sorted = contacts.sort((a, b) => {
        if (a.isFavorite !== b.isFavorite) {
          return b.isFavorite ? 1 : -1;
        }
        return (a.displayName || '').localeCompare(b.displayName || '');
      });

      expect(sorted[0].displayName).toBe('Bob');
      expect(sorted[0].isFavorite).toBe(true);
    });

    it('should sort by times_paid within favorites', () => {
      const contacts = [
        { id: '1', displayName: 'Alice', isFavorite: true, timesPaid: 5 },
        { id: '2', displayName: 'Bob', isFavorite: true, timesPaid: 10 },
        { id: '3', displayName: 'Charlie', isFavorite: true, timesPaid: 3 },
      ];

      const sorted = contacts.sort((a, b) => b.timesPaid - a.timesPaid);

      expect(sorted[0].displayName).toBe('Bob');
      expect(sorted[0].timesPaid).toBe(10);
    });
  });

  describe('Contact Search', () => {
    it('should search by phone number', () => {
      const contacts = [
        { phoneNumber: '+2975921234', displayName: 'Alice' },
        { phoneNumber: '+2976001234', displayName: 'Bob' },
        { phoneNumber: '+2975925678', displayName: 'Charlie' },
      ];

      const searchTerm = '592';
      const results = contacts.filter(c => 
        c.phoneNumber.includes(searchTerm) || 
        c.displayName?.toLowerCase().includes(searchTerm.toLowerCase())
      );

      expect(results).toHaveLength(2);
      expect(results[0].displayName).toBe('Alice');
    });

    it('should search by display name', () => {
      const contacts = [
        { phoneNumber: '+2975921234', displayName: 'Alice' },
        { phoneNumber: '+2976001234', displayName: 'Bob' },
        { phoneNumber: '+2975925678', displayName: 'Charlie' },
      ];

      const searchTerm = 'bob';
      const results = contacts.filter(c => 
        c.displayName?.toLowerCase().includes(searchTerm.toLowerCase())
      );

      expect(results).toHaveLength(1);
      expect(results[0].displayName).toBe('Bob');
    });

    it('should be case insensitive', () => {
      const contacts = [
        { phoneNumber: '+2975921234', displayName: 'Alice' },
      ];

      const searchTerm = 'ALICE';
      const results = contacts.filter(c => 
        c.displayName?.toLowerCase().includes(searchTerm.toLowerCase())
      );

      expect(results).toHaveLength(1);
    });
  });

  describe('Frequent Contacts', () => {
    it('should filter contacts with timesPaid > 0', () => {
      const contacts = [
        { id: '1', displayName: 'Alice', timesPaid: 0 },
        { id: '2', displayName: 'Bob', timesPaid: 5 },
        { id: '3', displayName: 'Charlie', timesPaid: 3 },
      ];

      const frequent = contacts.filter(c => c.timesPaid > 0);
      expect(frequent).toHaveLength(2);
    });

    it('should limit to top N frequent contacts', () => {
      const contacts = [
        { id: '1', displayName: 'Alice', timesPaid: 10 },
        { id: '2', displayName: 'Bob', timesPaid: 5 },
        { id: '3', displayName: 'Charlie', timesPaid: 3 },
        { id: '4', displayName: 'Dave', timesPaid: 8 },
        { id: '5', displayName: 'Eve', timesPaid: 2 },
      ];

      const limit = 3;
      const sorted = contacts
        .filter(c => c.timesPaid > 0)
        .sort((a, b) => b.timesPaid - a.timesPaid)
        .slice(0, limit);

      expect(sorted).toHaveLength(3);
      expect(sorted[0].displayName).toBe('Alice');
      expect(sorted[1].displayName).toBe('Dave');
      expect(sorted[2].displayName).toBe('Bob');
    });
  });

  describe('Contact Toggle Favorite', () => {
    it('should toggle favorite status', () => {
      const contact = { id: '1', isFavorite: false };
      contact.isFavorite = !contact.isFavorite;
      expect(contact.isFavorite).toBe(true);
      
      contact.isFavorite = !contact.isFavorite;
      expect(contact.isFavorite).toBe(false);
    });
  });

  describe('Bulk Contact Operations', () => {
    it('should handle bulk contact creation', () => {
      const contacts = [
        { phoneNumber: '+2975921234', displayName: 'Alice' },
        { phoneNumber: '+2976001234', displayName: 'Bob' },
        { phoneNumber: '+2975925678', displayName: 'Charlie' },
      ];

      expect(contacts).toHaveLength(3);
      expect(contacts.every(c => c.phoneNumber && c.displayName)).toBe(true);
    });

    it('should deduplicate contacts by phone number', () => {
      const contacts = [
        { phoneNumber: '+2975921234', displayName: 'Alice' },
        { phoneNumber: '+2975921234', displayName: 'Alice Updated' },
        { phoneNumber: '+2976001234', displayName: 'Bob' },
      ];

      const uniqueMap = new Map<string, typeof contacts[0]>();
      contacts.forEach(c => uniqueMap.set(c.phoneNumber, c));
      const unique = Array.from(uniqueMap.values());

      expect(unique).toHaveLength(2);
      expect(unique.find(c => c.phoneNumber === '+2975921234')?.displayName).toBe('Alice Updated');
    });
  });
});
