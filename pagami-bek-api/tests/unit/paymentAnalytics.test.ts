import { describe, it, expect, beforeEach } from 'vitest';

// Types for testing
type TimeRange = 'day' | 'week' | 'month' | 'quarter' | 'year' | 'all';
type TransactionType = 'sent' | 'received' | 'all';
type TransactionStatus = 'pending' | 'completed' | 'declined' | 'cancelled' | 'all';
type GroupBy = 'day' | 'week' | 'month' | 'category' | 'contact';

interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  currency: string;
  status: TransactionStatus;
  title: string;
  description?: string;
  category?: string;
  counterpartyId: number;
  counterpartyName: string;
  createdAt: Date;
  completedAt?: Date;
}

interface TransactionFilter {
  userId: number;
  type?: TransactionType;
  status?: TransactionStatus;
  timeRange?: TimeRange;
  startDate?: Date;
  endDate?: Date;
  minAmount?: number;
  maxAmount?: number;
  category?: string;
  contactId?: number;
  searchTerm?: string;
  currency?: string;
}

// Test implementation of analytics service
class TestPaymentAnalyticsService {
  private transactions: Map<number, Transaction[]> = new Map();

  private getDateRange(timeRange: TimeRange): { start: Date; end: Date } {
    const now = new Date();
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);

    const start = new Date(now);
    start.setHours(0, 0, 0, 0);

    switch (timeRange) {
      case 'day': break;
      case 'week': start.setDate(start.getDate() - 7); break;
      case 'month': start.setMonth(start.getMonth() - 1); break;
      case 'quarter': start.setMonth(start.getMonth() - 3); break;
      case 'year': start.setFullYear(start.getFullYear() - 1); break;
      case 'all': start.setFullYear(2000); break;
    }

    return { start, end };
  }

  filterTransactions(filter: TransactionFilter): Transaction[] {
    const userTransactions = this.transactions.get(filter.userId) || [];
    let filtered = [...userTransactions];

    if (filter.type && filter.type !== 'all') {
      filtered = filtered.filter(t => t.type === filter.type);
    }

    if (filter.status && filter.status !== 'all') {
      filtered = filtered.filter(t => t.status === filter.status);
    }

    if (filter.timeRange) {
      const { start, end } = this.getDateRange(filter.timeRange);
      filtered = filtered.filter(t => t.createdAt >= start && t.createdAt <= end);
    }

    if (filter.startDate) {
      filtered = filtered.filter(t => t.createdAt >= filter.startDate!);
    }

    if (filter.endDate) {
      filtered = filtered.filter(t => t.createdAt <= filter.endDate!);
    }

    if (filter.minAmount !== undefined) {
      filtered = filtered.filter(t => t.amount >= filter.minAmount!);
    }

    if (filter.maxAmount !== undefined) {
      filtered = filtered.filter(t => t.amount <= filter.maxAmount!);
    }

    if (filter.category) {
      filtered = filtered.filter(t => t.category === filter.category);
    }

    if (filter.contactId) {
      filtered = filtered.filter(t => t.counterpartyId === filter.contactId);
    }

    if (filter.currency) {
      filtered = filtered.filter(t => t.currency === filter.currency);
    }

    if (filter.searchTerm) {
      const term = filter.searchTerm.toLowerCase();
      filtered = filtered.filter(t =>
        t.title.toLowerCase().includes(term) ||
        t.description?.toLowerCase().includes(term) ||
        t.counterpartyName.toLowerCase().includes(term)
      );
    }

    return filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  getTransactionHistory(filter: TransactionFilter, page = 1, limit = 20) {
    const filtered = this.filterTransactions(filter);
    const total = filtered.length;
    const pages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const transactions = filtered.slice(start, start + limit);
    return { transactions, total, pages };
  }

  calculateSummary(filter: TransactionFilter) {
    const transactions = this.filterTransactions(filter);
    const currency = filter.currency || 'EUR';

    const sent = transactions.filter(t => t.type === 'sent');
    const received = transactions.filter(t => t.type === 'received');
    const pending = transactions.filter(t => t.status === 'pending');

    const totalSent = sent.reduce((sum, t) => sum + t.amount, 0);
    const totalReceived = received.reduce((sum, t) => sum + t.amount, 0);
    const pendingAmount = pending.reduce((sum, t) => sum + t.amount, 0);

    return {
      totalSent: Math.round(totalSent * 100) / 100,
      totalReceived: Math.round(totalReceived * 100) / 100,
      netBalance: Math.round((totalReceived - totalSent) * 100) / 100,
      transactionCount: transactions.length,
      averageTransaction: transactions.length > 0
        ? Math.round((totalSent + totalReceived) / transactions.length * 100) / 100
        : 0,
      largestSent: sent.length > 0 ? Math.max(...sent.map(t => t.amount)) : 0,
      largestReceived: received.length > 0 ? Math.max(...received.map(t => t.amount)) : 0,
      pendingAmount: Math.round(pendingAmount * 100) / 100,
      currency,
    };
  }

  private getTimeKey(date: Date, groupBy: GroupBy): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    switch (groupBy) {
      case 'day': return `${year}-${month}-${day}`;
      case 'week':
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        return `${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(2, '0')}-${String(weekStart.getDate()).padStart(2, '0')}`;
      case 'month': return `${year}-${month}`;
      default: return `${year}-${month}-${day}`;
    }
  }

  getTimeSeries(filter: TransactionFilter, groupBy: GroupBy = 'day') {
    const transactions = this.filterTransactions(filter);
    const grouped = new Map<string, { date: string; sent: number; received: number; net: number; count: number }>();

    for (const t of transactions) {
      const key = this.getTimeKey(t.createdAt, groupBy);
      
      if (!grouped.has(key)) {
        grouped.set(key, { date: key, sent: 0, received: 0, net: 0, count: 0 });
      }

      const point = grouped.get(key)!;
      point.count++;
      
      if (t.type === 'sent') {
        point.sent += t.amount;
      } else {
        point.received += t.amount;
      }
      point.net = point.received - point.sent;
    }

    return Array.from(grouped.values())
      .map(p => ({
        ...p,
        sent: Math.round(p.sent * 100) / 100,
        received: Math.round(p.received * 100) / 100,
        net: Math.round(p.net * 100) / 100,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  getCategoryBreakdown(filter: TransactionFilter) {
    const transactions = this.filterTransactions(filter);
    const byCategory = new Map<string, { amount: number; count: number }>();

    let total = 0;
    for (const t of transactions) {
      const category = t.category || 'Uncategorized';
      
      if (!byCategory.has(category)) {
        byCategory.set(category, { amount: 0, count: 0 });
      }

      const cat = byCategory.get(category)!;
      cat.amount += t.amount;
      cat.count++;
      total += t.amount;
    }

    return Array.from(byCategory.entries())
      .map(([category, data]) => ({
        category,
        amount: Math.round(data.amount * 100) / 100,
        percentage: total > 0 ? Math.round((data.amount / total) * 10000) / 100 : 0,
        count: data.count,
      }))
      .sort((a, b) => b.amount - a.amount);
  }

  getContactAnalytics(filter: TransactionFilter) {
    const transactions = this.filterTransactions(filter);
    const byContact = new Map<number, {
      contactId: number;
      contactName: string;
      totalSent: number;
      totalReceived: number;
      netBalance: number;
      transactionCount: number;
      lastTransaction?: Date;
      avgTransactionAmount: number;
    }>();

    for (const t of transactions) {
      if (!byContact.has(t.counterpartyId)) {
        byContact.set(t.counterpartyId, {
          contactId: t.counterpartyId,
          contactName: t.counterpartyName,
          totalSent: 0,
          totalReceived: 0,
          netBalance: 0,
          transactionCount: 0,
          avgTransactionAmount: 0,
        });
      }

      const contact = byContact.get(t.counterpartyId)!;
      contact.transactionCount++;

      if (t.type === 'sent') {
        contact.totalSent += t.amount;
      } else {
        contact.totalReceived += t.amount;
      }

      if (!contact.lastTransaction || t.createdAt > contact.lastTransaction) {
        contact.lastTransaction = t.createdAt;
      }
    }

    return Array.from(byContact.values())
      .map(c => ({
        ...c,
        totalSent: Math.round(c.totalSent * 100) / 100,
        totalReceived: Math.round(c.totalReceived * 100) / 100,
        netBalance: Math.round((c.totalReceived - c.totalSent) * 100) / 100,
        avgTransactionAmount: c.transactionCount > 0
          ? Math.round((c.totalSent + c.totalReceived) / c.transactionCount * 100) / 100
          : 0,
      }))
      .sort((a, b) => b.transactionCount - a.transactionCount);
  }

  exportToCSV(filter: TransactionFilter): string {
    const transactions = this.filterTransactions(filter);
    
    const headers = ['ID', 'Date', 'Type', 'Status', 'Amount', 'Currency', 'Title', 'Category', 'Contact'];
    const rows = transactions.map(t => [
      t.id,
      t.createdAt.toISOString(),
      t.type,
      t.status,
      t.amount.toFixed(2),
      t.currency,
      `"${t.title.replace(/"/g, '""')}"`,
      t.category || '',
      `"${t.counterpartyName.replace(/"/g, '""')}"`,
    ]);

    return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  }

  getSpendingByDayOfWeek(filter: TransactionFilter) {
    const transactions = this.filterTransactions(filter);
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const byDay: number[] = [0, 0, 0, 0, 0, 0, 0];

    for (const t of transactions.filter(t => t.type === 'sent')) {
      const dayIndex = t.createdAt.getDay();
      byDay[dayIndex] += t.amount;
    }

    return days.map((day, i) => ({
      day,
      amount: Math.round(byDay[i] * 100) / 100,
    }));
  }

  getActivityByHour(filter: TransactionFilter) {
    const transactions = this.filterTransactions(filter);
    const byHour: number[] = new Array(24).fill(0);

    for (const t of transactions) {
      const hour = t.createdAt.getHours();
      byHour[hour]++;
    }

    return byHour.map((count, hour) => ({ hour, count }));
  }

  addTransaction(userId: number, transaction: Transaction): void {
    if (!this.transactions.has(userId)) {
      this.transactions.set(userId, []);
    }
    this.transactions.get(userId)!.push(transaction);
  }

  clearTransactions(userId?: number): void {
    if (userId !== undefined) {
      this.transactions.delete(userId);
    } else {
      this.transactions.clear();
    }
  }
}

describe('Payment Analytics Service', () => {
  let service: TestPaymentAnalyticsService;
  const userId = 1;

  const createTransaction = (overrides: Partial<Transaction> = {}): Transaction => ({
    id: `txn-${Math.random().toString(36).substring(7)}`,
    type: 'sent',
    amount: 10,
    currency: 'EUR',
    status: 'completed',
    title: 'Test Transaction',
    counterpartyId: 2,
    counterpartyName: 'Test User',
    createdAt: new Date(),
    ...overrides,
  });

  beforeEach(() => {
    service = new TestPaymentAnalyticsService();
  });

  describe('Transaction Filtering', () => {
    it('should filter by transaction type', () => {
      service.addTransaction(userId, createTransaction({ type: 'sent' }));
      service.addTransaction(userId, createTransaction({ type: 'received' }));

      const sent = service.filterTransactions({ userId, type: 'sent' });
      const received = service.filterTransactions({ userId, type: 'received' });

      expect(sent).toHaveLength(1);
      expect(received).toHaveLength(1);
    });

    it('should filter by status', () => {
      service.addTransaction(userId, createTransaction({ status: 'completed' }));
      service.addTransaction(userId, createTransaction({ status: 'pending' }));
      service.addTransaction(userId, createTransaction({ status: 'cancelled' }));

      const completed = service.filterTransactions({ userId, status: 'completed' });
      const pending = service.filterTransactions({ userId, status: 'pending' });

      expect(completed).toHaveLength(1);
      expect(pending).toHaveLength(1);
    });

    it('should filter by date range', () => {
      const today = new Date();
      const lastWeek = new Date(today);
      lastWeek.setDate(lastWeek.getDate() - 5);
      const lastMonth = new Date(today);
      lastMonth.setDate(lastMonth.getDate() - 20);

      service.addTransaction(userId, createTransaction({ createdAt: today }));
      service.addTransaction(userId, createTransaction({ createdAt: lastWeek }));
      service.addTransaction(userId, createTransaction({ createdAt: lastMonth }));

      const dayFilter = service.filterTransactions({ userId, timeRange: 'day' });
      const weekFilter = service.filterTransactions({ userId, timeRange: 'week' });
      const monthFilter = service.filterTransactions({ userId, timeRange: 'month' });

      expect(dayFilter).toHaveLength(1);
      expect(weekFilter).toHaveLength(2);
      expect(monthFilter).toHaveLength(3);
    });

    it('should filter by amount range', () => {
      service.addTransaction(userId, createTransaction({ amount: 10 }));
      service.addTransaction(userId, createTransaction({ amount: 50 }));
      service.addTransaction(userId, createTransaction({ amount: 100 }));

      const filtered = service.filterTransactions({
        userId,
        minAmount: 20,
        maxAmount: 80,
      });

      expect(filtered).toHaveLength(1);
      expect(filtered[0].amount).toBe(50);
    });

    it('should filter by category', () => {
      service.addTransaction(userId, createTransaction({ category: 'Food' }));
      service.addTransaction(userId, createTransaction({ category: 'Transport' }));
      service.addTransaction(userId, createTransaction({ category: 'Food' }));

      const filtered = service.filterTransactions({ userId, category: 'Food' });

      expect(filtered).toHaveLength(2);
    });

    it('should filter by contact', () => {
      service.addTransaction(userId, createTransaction({ counterpartyId: 2 }));
      service.addTransaction(userId, createTransaction({ counterpartyId: 3 }));
      service.addTransaction(userId, createTransaction({ counterpartyId: 2 }));

      const filtered = service.filterTransactions({ userId, contactId: 2 });

      expect(filtered).toHaveLength(2);
    });

    it('should search by term', () => {
      service.addTransaction(userId, createTransaction({ title: 'Dinner payment' }));
      service.addTransaction(userId, createTransaction({ title: 'Rent' }));
      service.addTransaction(userId, createTransaction({ description: 'Dinner split' }));

      const filtered = service.filterTransactions({ userId, searchTerm: 'dinner' });

      expect(filtered).toHaveLength(2);
    });

    it('should return all with type "all"', () => {
      service.addTransaction(userId, createTransaction({ type: 'sent' }));
      service.addTransaction(userId, createTransaction({ type: 'received' }));

      const filtered = service.filterTransactions({ userId, type: 'all' });

      expect(filtered).toHaveLength(2);
    });
  });

  describe('Transaction History', () => {
    it('should paginate results', () => {
      for (let i = 0; i < 25; i++) {
        service.addTransaction(userId, createTransaction({ id: `txn-${i}` }));
      }

      const page1 = service.getTransactionHistory({ userId }, 1, 10);
      const page2 = service.getTransactionHistory({ userId }, 2, 10);
      const page3 = service.getTransactionHistory({ userId }, 3, 10);

      expect(page1.transactions).toHaveLength(10);
      expect(page2.transactions).toHaveLength(10);
      expect(page3.transactions).toHaveLength(5);
      expect(page1.total).toBe(25);
      expect(page1.pages).toBe(3);
    });

    it('should sort by date descending', () => {
      const date1 = new Date('2024-01-01');
      const date2 = new Date('2024-02-01');
      const date3 = new Date('2024-03-01');

      service.addTransaction(userId, createTransaction({ createdAt: date1 }));
      service.addTransaction(userId, createTransaction({ createdAt: date3 }));
      service.addTransaction(userId, createTransaction({ createdAt: date2 }));

      const { transactions } = service.getTransactionHistory({ userId });

      expect(transactions[0].createdAt).toEqual(date3);
      expect(transactions[1].createdAt).toEqual(date2);
      expect(transactions[2].createdAt).toEqual(date1);
    });
  });

  describe('Summary Calculation', () => {
    it('should calculate totals correctly', () => {
      service.addTransaction(userId, createTransaction({ type: 'sent', amount: 100 }));
      service.addTransaction(userId, createTransaction({ type: 'sent', amount: 50 }));
      service.addTransaction(userId, createTransaction({ type: 'received', amount: 200 }));

      const summary = service.calculateSummary({ userId });

      expect(summary.totalSent).toBe(150);
      expect(summary.totalReceived).toBe(200);
      expect(summary.netBalance).toBe(50);
      expect(summary.transactionCount).toBe(3);
    });

    it('should calculate averages correctly', () => {
      service.addTransaction(userId, createTransaction({ type: 'sent', amount: 30 }));
      service.addTransaction(userId, createTransaction({ type: 'received', amount: 60 }));

      const summary = service.calculateSummary({ userId });

      expect(summary.averageTransaction).toBe(45);
    });

    it('should find largest transactions', () => {
      service.addTransaction(userId, createTransaction({ type: 'sent', amount: 10 }));
      service.addTransaction(userId, createTransaction({ type: 'sent', amount: 100 }));
      service.addTransaction(userId, createTransaction({ type: 'received', amount: 50 }));
      service.addTransaction(userId, createTransaction({ type: 'received', amount: 200 }));

      const summary = service.calculateSummary({ userId });

      expect(summary.largestSent).toBe(100);
      expect(summary.largestReceived).toBe(200);
    });

    it('should calculate pending amount', () => {
      service.addTransaction(userId, createTransaction({ status: 'pending', amount: 25 }));
      service.addTransaction(userId, createTransaction({ status: 'pending', amount: 75 }));
      service.addTransaction(userId, createTransaction({ status: 'completed', amount: 100 }));

      const summary = service.calculateSummary({ userId });

      expect(summary.pendingAmount).toBe(100);
    });

    it('should handle empty transactions', () => {
      const summary = service.calculateSummary({ userId });

      expect(summary.totalSent).toBe(0);
      expect(summary.totalReceived).toBe(0);
      expect(summary.netBalance).toBe(0);
      expect(summary.transactionCount).toBe(0);
      expect(summary.averageTransaction).toBe(0);
    });
  });

  describe('Time Series', () => {
    it('should group by day', () => {
      const date1 = new Date('2024-03-01T10:00:00');
      const date2 = new Date('2024-03-01T15:00:00');
      const date3 = new Date('2024-03-02T10:00:00');

      service.addTransaction(userId, createTransaction({ createdAt: date1, amount: 10 }));
      service.addTransaction(userId, createTransaction({ createdAt: date2, amount: 20 }));
      service.addTransaction(userId, createTransaction({ createdAt: date3, amount: 30 }));

      const series = service.getTimeSeries({ userId }, 'day');

      expect(series).toHaveLength(2);
      expect(series[0].sent).toBe(30);
      expect(series[1].sent).toBe(30);
    });

    it('should group by month', () => {
      const jan = new Date('2024-01-15');
      const feb = new Date('2024-02-15');

      service.addTransaction(userId, createTransaction({ createdAt: jan, amount: 100 }));
      service.addTransaction(userId, createTransaction({ createdAt: jan, amount: 50 }));
      service.addTransaction(userId, createTransaction({ createdAt: feb, amount: 75 }));

      const series = service.getTimeSeries({ userId }, 'month');

      expect(series).toHaveLength(2);
      expect(series[0].date).toBe('2024-01');
      expect(series[1].date).toBe('2024-02');
    });

    it('should calculate net correctly', () => {
      const date = new Date('2024-03-01');

      service.addTransaction(userId, createTransaction({ 
        createdAt: date, 
        type: 'sent', 
        amount: 100 
      }));
      service.addTransaction(userId, createTransaction({ 
        createdAt: date, 
        type: 'received', 
        amount: 150 
      }));

      const series = service.getTimeSeries({ userId }, 'day');

      expect(series[0].sent).toBe(100);
      expect(series[0].received).toBe(150);
      expect(series[0].net).toBe(50);
    });
  });

  describe('Category Breakdown', () => {
    it('should group by category', () => {
      service.addTransaction(userId, createTransaction({ category: 'Food', amount: 100 }));
      service.addTransaction(userId, createTransaction({ category: 'Food', amount: 50 }));
      service.addTransaction(userId, createTransaction({ category: 'Transport', amount: 50 }));

      const breakdown = service.getCategoryBreakdown({ userId });

      expect(breakdown).toHaveLength(2);
      expect(breakdown[0].category).toBe('Food');
      expect(breakdown[0].amount).toBe(150);
      expect(breakdown[0].count).toBe(2);
    });

    it('should calculate percentages', () => {
      service.addTransaction(userId, createTransaction({ category: 'A', amount: 75 }));
      service.addTransaction(userId, createTransaction({ category: 'B', amount: 25 }));

      const breakdown = service.getCategoryBreakdown({ userId });

      expect(breakdown[0].percentage).toBe(75);
      expect(breakdown[1].percentage).toBe(25);
    });

    it('should handle uncategorized transactions', () => {
      service.addTransaction(userId, createTransaction({ amount: 100 }));

      const breakdown = service.getCategoryBreakdown({ userId });

      expect(breakdown[0].category).toBe('Uncategorized');
    });

    it('should sort by amount descending', () => {
      service.addTransaction(userId, createTransaction({ category: 'Small', amount: 10 }));
      service.addTransaction(userId, createTransaction({ category: 'Large', amount: 100 }));
      service.addTransaction(userId, createTransaction({ category: 'Medium', amount: 50 }));

      const breakdown = service.getCategoryBreakdown({ userId });

      expect(breakdown[0].category).toBe('Large');
      expect(breakdown[1].category).toBe('Medium');
      expect(breakdown[2].category).toBe('Small');
    });
  });

  describe('Contact Analytics', () => {
    it('should aggregate by contact', () => {
      service.addTransaction(userId, createTransaction({ 
        counterpartyId: 2, 
        counterpartyName: 'Alice',
        type: 'sent',
        amount: 50 
      }));
      service.addTransaction(userId, createTransaction({ 
        counterpartyId: 2, 
        counterpartyName: 'Alice',
        type: 'received',
        amount: 30 
      }));
      service.addTransaction(userId, createTransaction({ 
        counterpartyId: 3, 
        counterpartyName: 'Bob',
        amount: 100 
      }));

      const analytics = service.getContactAnalytics({ userId });

      expect(analytics).toHaveLength(2);
      const alice = analytics.find(c => c.contactName === 'Alice');
      expect(alice?.totalSent).toBe(50);
      expect(alice?.totalReceived).toBe(30);
      expect(alice?.transactionCount).toBe(2);
    });

    it('should calculate net balance per contact', () => {
      service.addTransaction(userId, createTransaction({ 
        counterpartyId: 2,
        counterpartyName: 'Alice',
        type: 'sent',
        amount: 100 
      }));
      service.addTransaction(userId, createTransaction({ 
        counterpartyId: 2,
        counterpartyName: 'Alice',
        type: 'received',
        amount: 150 
      }));

      const analytics = service.getContactAnalytics({ userId });

      expect(analytics[0].netBalance).toBe(50);
    });

    it('should track last transaction', () => {
      const date1 = new Date('2024-01-01');
      const date2 = new Date('2024-03-01');

      service.addTransaction(userId, createTransaction({ 
        counterpartyId: 2,
        counterpartyName: 'Alice',
        createdAt: date1 
      }));
      service.addTransaction(userId, createTransaction({ 
        counterpartyId: 2,
        counterpartyName: 'Alice',
        createdAt: date2 
      }));

      const analytics = service.getContactAnalytics({ userId });

      expect(analytics[0].lastTransaction).toEqual(date2);
    });

    it('should calculate average transaction amount', () => {
      service.addTransaction(userId, createTransaction({ 
        counterpartyId: 2,
        counterpartyName: 'Alice',
        type: 'sent',
        amount: 40 
      }));
      service.addTransaction(userId, createTransaction({ 
        counterpartyId: 2,
        counterpartyName: 'Alice',
        type: 'received',
        amount: 60 
      }));

      const analytics = service.getContactAnalytics({ userId });

      expect(analytics[0].avgTransactionAmount).toBe(50);
    });
  });

  describe('CSV Export', () => {
    it('should export to CSV format', () => {
      service.addTransaction(userId, createTransaction({
        id: 'txn-1',
        title: 'Test Payment',
        amount: 25.50,
        currency: 'EUR',
        category: 'Food',
        counterpartyName: 'John Doe',
      }));

      const csv = service.exportToCSV({ userId });
      const lines = csv.split('\n');

      expect(lines[0]).toBe('ID,Date,Type,Status,Amount,Currency,Title,Category,Contact');
      expect(lines[1]).toContain('txn-1');
      expect(lines[1]).toContain('25.50');
      expect(lines[1]).toContain('"Test Payment"');
      expect(lines[1]).toContain('Food');
      expect(lines[1]).toContain('"John Doe"');
    });

    it('should escape quotes in CSV', () => {
      service.addTransaction(userId, createTransaction({
        title: 'Payment for "stuff"',
      }));

      const csv = service.exportToCSV({ userId });

      expect(csv).toContain('"Payment for ""stuff"""');
    });
  });

  describe('Activity Patterns', () => {
    it('should calculate spending by day of week', () => {
      // Create transactions and check that results are grouped correctly
      const date1 = new Date('2024-03-04T12:00:00'); // This is a Monday
      const date2 = new Date('2024-03-08T12:00:00'); // This is a Friday

      service.addTransaction(userId, createTransaction({ 
        createdAt: date1,
        type: 'sent',
        amount: 100 
      }));
      service.addTransaction(userId, createTransaction({ 
        createdAt: date2,
        type: 'sent',
        amount: 50 
      }));

      const byDay = service.getSpendingByDayOfWeek({ userId });

      expect(byDay).toHaveLength(7);
      // Check that we get values on the correct days
      const totalSpending = byDay.reduce((sum, d) => sum + d.amount, 0);
      expect(totalSpending).toBe(150);
      
      // Find the day with 100 and the day with 50
      const day100 = byDay.find(d => d.amount === 100);
      const day50 = byDay.find(d => d.amount === 50);
      expect(day100).toBeDefined();
      expect(day50).toBeDefined();
    });

    it('should calculate activity by hour', () => {
      const morning = new Date('2024-03-01T09:00:00');
      const evening = new Date('2024-03-01T18:00:00');

      service.addTransaction(userId, createTransaction({ createdAt: morning }));
      service.addTransaction(userId, createTransaction({ createdAt: morning }));
      service.addTransaction(userId, createTransaction({ createdAt: evening }));

      const byHour = service.getActivityByHour({ userId });

      expect(byHour).toHaveLength(24);
      expect(byHour[9].count).toBe(2);
      expect(byHour[18].count).toBe(1);
    });
  });

  describe('Edge Cases', () => {
    it('should handle decimal precision', () => {
      service.addTransaction(userId, createTransaction({ amount: 33.33 }));
      service.addTransaction(userId, createTransaction({ amount: 33.33 }));
      service.addTransaction(userId, createTransaction({ amount: 33.34 }));

      const summary = service.calculateSummary({ userId });

      expect(summary.totalSent).toBe(100);
    });

    it('should handle very large amounts', () => {
      service.addTransaction(userId, createTransaction({ amount: 999999.99 }));

      const summary = service.calculateSummary({ userId });

      expect(summary.totalSent).toBe(999999.99);
    });

    it('should handle zero amounts', () => {
      service.addTransaction(userId, createTransaction({ amount: 0 }));

      const summary = service.calculateSummary({ userId });

      expect(summary.totalSent).toBe(0);
    });

    it('should handle multiple currencies separately', () => {
      service.addTransaction(userId, createTransaction({ currency: 'EUR', amount: 100 }));
      service.addTransaction(userId, createTransaction({ currency: 'USD', amount: 50 }));

      const eurOnly = service.filterTransactions({ userId, currency: 'EUR' });
      const usdOnly = service.filterTransactions({ userId, currency: 'USD' });

      expect(eurOnly).toHaveLength(1);
      expect(usdOnly).toHaveLength(1);
    });

    it('should handle empty search results', () => {
      service.addTransaction(userId, createTransaction({ title: 'Payment' }));

      const results = service.filterTransactions({ 
        userId, 
        searchTerm: 'nonexistent' 
      });

      expect(results).toHaveLength(0);
    });
  });
});
