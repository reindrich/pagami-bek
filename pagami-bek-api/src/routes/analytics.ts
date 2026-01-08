/**
 * Analytics Routes
 * Payment history, statistics and spending insights
 */

import { Router, Request, Response } from 'express';
import paymentAnalyticsService, {
  TimeRange,
  TransactionType,
  TransactionStatus,
  GroupBy,
  TransactionFilter,
} from '../services/paymentAnalyticsService';

const router = Router();

/**
 * GET /analytics/history
 * Get transaction history with pagination and filters
 */
router.get('/history', (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.query.userId as string) || 1;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const filter: TransactionFilter = {
      userId,
      type: (req.query.type as TransactionType) || 'all',
      status: (req.query.status as TransactionStatus) || 'all',
      timeRange: req.query.timeRange as TimeRange,
      category: req.query.category as string,
      contactId: req.query.contactId ? parseInt(req.query.contactId as string) : undefined,
      searchTerm: req.query.search as string,
      currency: req.query.currency as string,
      minAmount: req.query.minAmount ? parseFloat(req.query.minAmount as string) : undefined,
      maxAmount: req.query.maxAmount ? parseFloat(req.query.maxAmount as string) : undefined,
    };

    if (req.query.startDate) {
      filter.startDate = new Date(req.query.startDate as string);
    }
    if (req.query.endDate) {
      filter.endDate = new Date(req.query.endDate as string);
    }

    const result = paymentAnalyticsService.getTransactionHistory(filter, page, limit);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch transaction history',
    });
  }
});

/**
 * GET /analytics/summary
 * Get transaction summary statistics
 */
router.get('/summary', (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.query.userId as string) || 1;
    const timeRange = (req.query.timeRange as TimeRange) || 'month';

    const filter: TransactionFilter = {
      userId,
      timeRange,
      type: (req.query.type as TransactionType) || 'all',
      currency: req.query.currency as string,
    };

    const summary = paymentAnalyticsService.calculateSummary(filter);

    res.json({
      success: true,
      data: summary,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to calculate summary',
    });
  }
});

/**
 * GET /analytics/timeseries
 * Get time series data for charts
 */
router.get('/timeseries', (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.query.userId as string) || 1;
    const timeRange = (req.query.timeRange as TimeRange) || 'month';
    const groupBy = (req.query.groupBy as GroupBy) || 'day';

    const filter: TransactionFilter = {
      userId,
      timeRange,
      type: (req.query.type as TransactionType) || 'all',
    };

    const data = paymentAnalyticsService.getTimeSeries(filter, groupBy);

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch time series data',
    });
  }
});

/**
 * GET /analytics/categories
 * Get spending breakdown by category
 */
router.get('/categories', (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.query.userId as string) || 1;
    const timeRange = (req.query.timeRange as TimeRange) || 'month';

    const filter: TransactionFilter = {
      userId,
      timeRange,
      type: (req.query.type as TransactionType) || 'all',
    };

    const data = paymentAnalyticsService.getCategoryBreakdown(filter);

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch category breakdown',
    });
  }
});

/**
 * GET /analytics/contacts
 * Get analytics per contact
 */
router.get('/contacts', (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.query.userId as string) || 1;
    const timeRange = (req.query.timeRange as TimeRange) || 'month';

    const filter: TransactionFilter = {
      userId,
      timeRange,
    };

    const data = paymentAnalyticsService.getContactAnalytics(filter);

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch contact analytics',
    });
  }
});

/**
 * GET /analytics/insights
 * Get spending insights and recommendations
 */
router.get('/insights', (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.query.userId as string) || 1;

    const insights = paymentAnalyticsService.generateInsights(userId);

    res.json({
      success: true,
      data: insights,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to generate insights',
    });
  }
});

/**
 * GET /analytics/comparison
 * Get monthly comparison data
 */
router.get('/comparison', (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.query.userId as string) || 1;

    const comparison = paymentAnalyticsService.getMonthlyComparison(userId);

    res.json({
      success: true,
      data: comparison,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch comparison data',
    });
  }
});

/**
 * GET /analytics/dashboard
 * Get complete dashboard statistics
 */
router.get('/dashboard', (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.query.userId as string) || 1;
    const timeRange = (req.query.timeRange as TimeRange) || 'month';

    const stats = paymentAnalyticsService.getDashboardStats(userId, timeRange);

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch dashboard data',
    });
  }
});

/**
 * GET /analytics/export
 * Export transactions to CSV
 */
router.get('/export', (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.query.userId as string) || 1;
    const timeRange = (req.query.timeRange as TimeRange) || 'all';

    const filter: TransactionFilter = {
      userId,
      timeRange,
      type: (req.query.type as TransactionType) || 'all',
      status: (req.query.status as TransactionStatus) || 'all',
    };

    const csv = paymentAnalyticsService.exportToCSV(filter);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=transactions-${Date.now()}.csv`);
    res.send(csv);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to export transactions',
    });
  }
});

/**
 * GET /analytics/search
 * Search transactions
 */
router.get('/search', (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.query.userId as string) || 1;
    const query = req.query.q as string;
    const limit = parseInt(req.query.limit as string) || 10;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required',
      });
    }

    const results = paymentAnalyticsService.searchTransactions(userId, query, limit);

    res.json({
      success: true,
      data: results,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Search failed',
    });
  }
});

/**
 * GET /analytics/activity/day
 * Get spending by day of week
 */
router.get('/activity/day', (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.query.userId as string) || 1;
    const timeRange = (req.query.timeRange as TimeRange) || 'month';

    const filter: TransactionFilter = { userId, timeRange };
    const data = paymentAnalyticsService.getSpendingByDayOfWeek(filter);

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch activity data',
    });
  }
});

/**
 * GET /analytics/activity/hour
 * Get activity by hour of day
 */
router.get('/activity/hour', (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.query.userId as string) || 1;
    const timeRange = (req.query.timeRange as TimeRange) || 'month';

    const filter: TransactionFilter = { userId, timeRange };
    const data = paymentAnalyticsService.getActivityByHour(filter);

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch activity data',
    });
  }
});

export default router;
