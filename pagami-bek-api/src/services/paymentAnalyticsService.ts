/**
 * Payment Analytics Service
 * Provides transaction history, statistics, and spending insights
 */

export type TimeRange = 'day' | 'week' | 'month' | 'quarter' | 'year' | 'all';
export type TransactionType = 'sent' | 'received' | 'all';
export type TransactionStatus = 'pending' | 'completed' | 'declined' | 'cancelled' | 'all';
export type GroupBy = 'day' | 'week' | 'month' | 'category' | 'contact';

export interface Transaction {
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
  metadata?: Record<string, unknown>;
}

export interface TransactionFilter {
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

export interface TransactionSummary {
  totalSent: number;
  totalReceived: number;
  netBalance: number;
  transactionCount: number;
  averageTransaction: number;
  largestSent: number;
  largestReceived: number;
  pendingAmount: number;
  currency: string;
}

export interface TimeSeriesPoint {
  date: string;
  sent: number;
  received: number;
  net: number;
  count: number;
}

export interface CategoryBreakdown {
  category: string;
  amount: number;
  percentage: number;
  count: number;
}

export interface ContactAnalytics {
  contactId: number;
  contactName: string;
  totalSent: number;
  totalReceived: number;
  netBalance: number;
  transactionCount: number;
  lastTransaction?: Date;
  avgTransactionAmount: number;
}

export interface SpendingInsight {
  type: 'trend' | 'anomaly' | 'recommendation' | 'achievement';
  title: string;
  description: string;
  value?: number;
  changePercent?: number;
  category?: string;
  severity?: 'info' | 'warning' | 'success';
}

export interface MonthlyComparison {
  currentMonth: TransactionSummary;
  previousMonth: TransactionSummary;
  sentChange: number;
  receivedChange: number;
  countChange: number;
}

export interface DashboardStats {
  summary: TransactionSummary;
  recentTransactions: Transaction[];
  topContacts: ContactAnalytics[];
  categoryBreakdown: CategoryBreakdown[];
  insights: SpendingInsight[];
  monthlyComparison: MonthlyComparison;
}

class PaymentAnalyticsService {
  // Mock data store for transactions
  private transactions: Map<number, Transaction[]> = new Map();

  /**
   * Get date range from TimeRange enum
   */
  private getDateRange(timeRange: TimeRange): { start: Date; end: Date } {
    const now = new Date();
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);

    const start = new Date(now);
    start.setHours(0, 0, 0, 0);

    switch (timeRange) {
      case 'day':
        break;
      case 'week':
        start.setDate(start.getDate() - 7);
        break;
      case 'month':
        start.setMonth(start.getMonth() - 1);
        break;
      case 'quarter':
        start.setMonth(start.getMonth() - 3);
        break;
      case 'year':
        start.setFullYear(start.getFullYear() - 1);
        break;
      case 'all':
        start.setFullYear(2000);
        break;
    }

    return { start, end };
  }

  /**
   * Filter transactions by criteria
   */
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

  /**
   * Get transaction history with pagination
   */
  getTransactionHistory(
    filter: TransactionFilter,
    page: number = 1,
    limit: number = 20
  ): { transactions: Transaction[]; total: number; pages: number } {
    const filtered = this.filterTransactions(filter);
    const total = filtered.length;
    const pages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const transactions = filtered.slice(start, start + limit);

    return { transactions, total, pages };
  }

  /**
   * Calculate transaction summary statistics
   */
  calculateSummary(filter: TransactionFilter): TransactionSummary {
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

  /**
   * Get time series data for charting
   */
  getTimeSeries(filter: TransactionFilter, groupBy: GroupBy = 'day'): TimeSeriesPoint[] {
    const transactions = this.filterTransactions(filter);
    const grouped = new Map<string, TimeSeriesPoint>();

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

    // Round values and sort by date
    return Array.from(grouped.values())
      .map(p => ({
        ...p,
        sent: Math.round(p.sent * 100) / 100,
        received: Math.round(p.received * 100) / 100,
        net: Math.round(p.net * 100) / 100,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  /**
   * Get time key based on groupBy parameter
   */
  private getTimeKey(date: Date, groupBy: GroupBy): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    switch (groupBy) {
      case 'day':
        return `${year}-${month}-${day}`;
      case 'week':
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        const wy = weekStart.getFullYear();
        const wm = String(weekStart.getMonth() + 1).padStart(2, '0');
        const wd = String(weekStart.getDate()).padStart(2, '0');
        return `${wy}-${wm}-${wd}`;
      case 'month':
        return `${year}-${month}`;
      default:
        return `${year}-${month}-${day}`;
    }
  }

  /**
   * Get category breakdown
   */
  getCategoryBreakdown(filter: TransactionFilter): CategoryBreakdown[] {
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

  /**
   * Get analytics per contact
   */
  getContactAnalytics(filter: TransactionFilter): ContactAnalytics[] {
    const transactions = this.filterTransactions(filter);
    const byContact = new Map<number, ContactAnalytics>();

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

  /**
   * Generate spending insights
   */
  generateInsights(userId: number): SpendingInsight[] {
    const insights: SpendingInsight[] = [];

    // Current month vs previous month
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const previousMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    const currentMonthSummary = this.calculateSummary({
      userId,
      startDate: currentMonthStart,
      endDate: now,
    });

    const previousMonthSummary = this.calculateSummary({
      userId,
      startDate: previousMonthStart,
      endDate: previousMonthEnd,
    });

    // Spending trend
    if (previousMonthSummary.totalSent > 0) {
      const changePercent = ((currentMonthSummary.totalSent - previousMonthSummary.totalSent) 
        / previousMonthSummary.totalSent) * 100;
      
      if (Math.abs(changePercent) > 10) {
        insights.push({
          type: 'trend',
          title: changePercent > 0 ? 'Spending Increased' : 'Spending Decreased',
          description: `Your spending is ${Math.abs(Math.round(changePercent))}% ${changePercent > 0 ? 'higher' : 'lower'} than last month.`,
          changePercent: Math.round(changePercent * 100) / 100,
          severity: changePercent > 20 ? 'warning' : 'info',
        });
      }
    }

    // Income trend
    if (previousMonthSummary.totalReceived > 0) {
      const changePercent = ((currentMonthSummary.totalReceived - previousMonthSummary.totalReceived)
        / previousMonthSummary.totalReceived) * 100;
      
      if (Math.abs(changePercent) > 10) {
        insights.push({
          type: 'trend',
          title: changePercent > 0 ? 'Income Increased' : 'Income Decreased',
          description: `You received ${Math.abs(Math.round(changePercent))}% ${changePercent > 0 ? 'more' : 'less'} than last month.`,
          changePercent: Math.round(changePercent * 100) / 100,
          severity: changePercent > 0 ? 'success' : 'info',
        });
      }
    }

    // Pending payments
    if (currentMonthSummary.pendingAmount > 0) {
      insights.push({
        type: 'recommendation',
        title: 'Pending Payments',
        description: `You have €${currentMonthSummary.pendingAmount.toFixed(2)} in pending payments.`,
        value: currentMonthSummary.pendingAmount,
        severity: 'info',
      });
    }

    // Positive balance achievement
    if (currentMonthSummary.netBalance > 0) {
      insights.push({
        type: 'achievement',
        title: 'Positive Balance',
        description: `Great! You've received more than you spent this month.`,
        value: currentMonthSummary.netBalance,
        severity: 'success',
      });
    }

    // Top spending category
    const categories = this.getCategoryBreakdown({ userId, timeRange: 'month' });
    if (categories.length > 0 && categories[0].percentage > 40) {
      insights.push({
        type: 'anomaly',
        title: 'Concentrated Spending',
        description: `${categories[0].percentage.toFixed(0)}% of your spending is in "${categories[0].category}".`,
        category: categories[0].category,
        value: categories[0].amount,
        severity: 'warning',
      });
    }

    return insights;
  }

  /**
   * Get monthly comparison data
   */
  getMonthlyComparison(userId: number): MonthlyComparison {
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const previousMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    const currentMonth = this.calculateSummary({
      userId,
      startDate: currentMonthStart,
      endDate: now,
    });

    const previousMonth = this.calculateSummary({
      userId,
      startDate: previousMonthStart,
      endDate: previousMonthEnd,
    });

    const calcChange = (current: number, previous: number): number => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return Math.round(((current - previous) / previous) * 10000) / 100;
    };

    return {
      currentMonth,
      previousMonth,
      sentChange: calcChange(currentMonth.totalSent, previousMonth.totalSent),
      receivedChange: calcChange(currentMonth.totalReceived, previousMonth.totalReceived),
      countChange: calcChange(currentMonth.transactionCount, previousMonth.transactionCount),
    };
  }

  /**
   * Get complete dashboard statistics
   */
  getDashboardStats(userId: number, timeRange: TimeRange = 'month'): DashboardStats {
    const filter: TransactionFilter = { userId, timeRange };

    const summary = this.calculateSummary(filter);
    const { transactions: recentTransactions } = this.getTransactionHistory(
      { userId },
      1,
      5
    );
    const topContacts = this.getContactAnalytics(filter).slice(0, 5);
    const categoryBreakdown = this.getCategoryBreakdown(filter);
    const insights = this.generateInsights(userId);
    const monthlyComparison = this.getMonthlyComparison(userId);

    return {
      summary,
      recentTransactions,
      topContacts,
      categoryBreakdown,
      insights,
      monthlyComparison,
    };
  }

  /**
   * Export transactions to CSV format
   */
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

  /**
   * Add a transaction (for testing purposes)
   */
  addTransaction(userId: number, transaction: Transaction): void {
    if (!this.transactions.has(userId)) {
      this.transactions.set(userId, []);
    }
    this.transactions.get(userId)!.push(transaction);
  }

  /**
   * Clear transactions (for testing purposes)
   */
  clearTransactions(userId?: number): void {
    if (userId !== undefined) {
      this.transactions.delete(userId);
    } else {
      this.transactions.clear();
    }
  }

  /**
   * Search transactions with fuzzy matching
   */
  searchTransactions(
    userId: number,
    query: string,
    limit: number = 10
  ): Transaction[] {
    return this.filterTransactions({
      userId,
      searchTerm: query,
    }).slice(0, limit);
  }

  /**
   * Get spending by day of week
   */
  getSpendingByDayOfWeek(filter: TransactionFilter): { day: string; amount: number }[] {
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

  /**
   * Get average transaction by hour of day
   */
  getActivityByHour(filter: TransactionFilter): { hour: number; count: number }[] {
    const transactions = this.filterTransactions(filter);
    const byHour: number[] = new Array(24).fill(0);

    for (const t of transactions) {
      const hour = t.createdAt.getHours();
      byHour[hour]++;
    }

    return byHour.map((count, hour) => ({ hour, count }));
  }
}

export const paymentAnalyticsService = new PaymentAnalyticsService();
export default paymentAnalyticsService;
