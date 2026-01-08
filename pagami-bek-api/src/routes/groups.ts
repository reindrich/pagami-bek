import { Router, Request, Response } from 'express';
import { groupSplittingService, SplitConfig, SplitMethod } from '../services/groupSplittingService';
import { logger } from '../utils/logger';

const router = Router();

/**
 * POST /groups/split/calculate
 * Calculate split amounts without creating an expense
 */
router.post('/split/calculate', async (req: Request, res: Response) => {
  try {
    const { totalAmount, currency, splitConfig } = req.body;

    if (!totalAmount || totalAmount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Valid total amount is required',
      });
    }

    if (!currency) {
      return res.status(400).json({
        success: false,
        error: 'Currency is required',
      });
    }

    if (!splitConfig || !splitConfig.method || !splitConfig.participants) {
      return res.status(400).json({
        success: false,
        error: 'Split configuration with method and participants is required',
      });
    }

    // Validate the split configuration
    const validation = groupSplittingService.validateSplitConfig(splitConfig);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: 'Invalid split configuration',
        details: validation.errors,
      });
    }

    const result = groupSplittingService.calculateSplit(totalAmount, currency, splitConfig);

    return res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    logger.error('Error calculating split:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to calculate split',
    });
  }
});

/**
 * POST /groups/expenses
 * Create a new group expense with split
 */
router.post('/expenses', async (req: Request, res: Response) => {
  try {
    const { title, description, totalAmount, currency, paidByUserId, splitConfig } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        error: 'Title is required',
      });
    }

    if (!totalAmount || totalAmount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Valid total amount is required',
      });
    }

    if (!paidByUserId) {
      return res.status(400).json({
        success: false,
        error: 'Payer user ID is required',
      });
    }

    if (!splitConfig) {
      return res.status(400).json({
        success: false,
        error: 'Split configuration is required',
      });
    }

    // Validate split configuration
    const validation = groupSplittingService.validateSplitConfig(splitConfig);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: 'Invalid split configuration',
        details: validation.errors,
      });
    }

    // Calculate the split
    const splitResult = groupSplittingService.calculateSplit(
      totalAmount,
      currency || 'EUR',
      splitConfig
    );

    // Mark the payer in results
    splitResult.participants = splitResult.participants.map(p => ({
      ...p,
      isPayer: p.userId === paidByUserId,
    }));

    // Calculate debts
    const debts = groupSplittingService.calculateDebts(splitResult, paidByUserId);

    // In a real implementation, we would save to database here
    const expense = {
      id: `exp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      title,
      description,
      totalAmount,
      currency: currency || 'EUR',
      paidByUserId,
      splitConfig,
      splitResult,
      debts,
      createdAt: new Date(),
    };

    logger.info('Created group expense:', { expenseId: expense.id });

    return res.status(201).json({
      success: true,
      data: expense,
    });
  } catch (error) {
    logger.error('Error creating group expense:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create group expense',
    });
  }
});

/**
 * GET /groups/expenses/:expenseId
 * Get a specific group expense
 */
router.get('/expenses/:expenseId', async (req: Request, res: Response) => {
  try {
    const { expenseId } = req.params;

    // In a real implementation, fetch from database
    // For now, return a mock response
    return res.json({
      success: true,
      data: {
        id: expenseId,
        message: 'Expense retrieval would be implemented with database',
      },
    });
  } catch (error) {
    logger.error('Error fetching expense:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch expense',
    });
  }
});

/**
 * POST /groups/debts/simplify
 * Simplify a list of debts to minimize transactions
 */
router.post('/debts/simplify', async (req: Request, res: Response) => {
  try {
    const { debts } = req.body;

    if (!debts || !Array.isArray(debts)) {
      return res.status(400).json({
        success: false,
        error: 'Debts array is required',
      });
    }

    // Validate debt structure
    for (const debt of debts) {
      if (!debt.fromUserId || !debt.toUserId || typeof debt.amount !== 'number') {
        return res.status(400).json({
          success: false,
          error: 'Each debt must have fromUserId, toUserId, and amount',
        });
      }
      if (debt.amount <= 0) {
        return res.status(400).json({
          success: false,
          error: 'Debt amounts must be positive',
        });
      }
    }

    const simplifiedDebts = groupSplittingService.simplifyGroupDebts(debts);

    return res.json({
      success: true,
      data: {
        originalCount: debts.length,
        simplifiedCount: simplifiedDebts.length,
        debts: simplifiedDebts,
      },
    });
  } catch (error) {
    logger.error('Error simplifying debts:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to simplify debts',
    });
  }
});

/**
 * GET /groups/split/methods
 * Get available split methods
 */
router.get('/split/methods', (_req: Request, res: Response) => {
  const methods: Array<{ method: SplitMethod; name: string; description: string }> = [
    {
      method: 'equal',
      name: 'Equal Split',
      description: 'Split the bill equally among all participants',
    },
    {
      method: 'percentage',
      name: 'Percentage Split',
      description: 'Split the bill by custom percentages (must sum to 100%)',
    },
    {
      method: 'exact',
      name: 'Exact Amounts',
      description: 'Specify exact amounts for each participant',
    },
    {
      method: 'shares',
      name: 'By Shares',
      description: 'Split by shares (e.g., 2 shares vs 1 share for 2:1 ratio)',
    },
  ];

  return res.json({
    success: true,
    data: methods,
  });
});

/**
 * POST /groups/split/validate
 * Validate a split configuration
 */
router.post('/split/validate', (req: Request, res: Response) => {
  try {
    const { splitConfig } = req.body;

    if (!splitConfig) {
      return res.status(400).json({
        success: false,
        error: 'Split configuration is required',
      });
    }

    const validation = groupSplittingService.validateSplitConfig(splitConfig);

    return res.json({
      success: true,
      data: validation,
    });
  } catch (error) {
    logger.error('Error validating split config:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to validate configuration',
    });
  }
});

export default router;
