/**
 * Recurring Requests Routes
 * API endpoints for scheduled recurring payment requests
 */

import { Router, Request, Response } from 'express';
import recurringRequestsService, {
  RecurrencePattern,
  RecurringStatus,
  CreateRecurringRequest,
} from '../services/recurringRequestsService';

const router = Router();

/**
 * POST /recurring
 * Create a new recurring schedule
 */
router.post('/', (req: Request, res: Response) => {
  try {
    const {
      userId,
      title,
      amount,
      currency,
      description,
      recipientIds,
      pattern,
      startDate,
      endDate,
      maxOccurrences,
      dayOfWeek,
      dayOfMonth,
      monthOfYear,
      metadata,
    } = req.body;

    const request: CreateRecurringRequest = {
      userId: userId || 1,
      title,
      amount,
      currency,
      description,
      recipientIds,
      pattern,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      maxOccurrences,
      dayOfWeek,
      dayOfMonth,
      monthOfYear,
      metadata,
    };

    // Validate
    const validation = recurringRequestsService.validateSchedule(request);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        errors: validation.errors,
      });
    }

    const schedule = recurringRequestsService.createSchedule(request);

    res.status(201).json({
      success: true,
      data: schedule,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to create recurring schedule',
    });
  }
});

/**
 * GET /recurring
 * Get all recurring schedules for a user
 */
router.get('/', (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.query.userId as string) || 1;
    const status = req.query.status as RecurringStatus | undefined;

    const schedules = recurringRequestsService.getUserSchedules(userId, status);

    res.json({
      success: true,
      data: schedules,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch recurring schedules',
    });
  }
});

/**
 * GET /recurring/:id
 * Get a specific recurring schedule
 */
router.get('/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const schedule = recurringRequestsService.getSchedule(id);

    if (!schedule) {
      return res.status(404).json({
        success: false,
        error: 'Schedule not found',
      });
    }

    res.json({
      success: true,
      data: schedule,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch schedule',
    });
  }
});

/**
 * PUT /recurring/:id
 * Update a recurring schedule
 */
router.put('/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, amount, description, recipientIds, endDate, maxOccurrences } = req.body;

    const updates: Record<string, unknown> = {};
    if (title !== undefined) updates.title = title;
    if (amount !== undefined) updates.amount = amount;
    if (description !== undefined) updates.description = description;
    if (recipientIds !== undefined) updates.recipientIds = recipientIds;
    if (endDate !== undefined) updates.endDate = new Date(endDate);
    if (maxOccurrences !== undefined) updates.maxOccurrences = maxOccurrences;

    const schedule = recurringRequestsService.updateSchedule(id, updates);

    if (!schedule) {
      return res.status(404).json({
        success: false,
        error: 'Schedule not found',
      });
    }

    res.json({
      success: true,
      data: schedule,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to update schedule',
    });
  }
});

/**
 * POST /recurring/:id/pause
 * Pause a recurring schedule
 */
router.post('/:id/pause', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const schedule = recurringRequestsService.pauseSchedule(id);

    if (!schedule) {
      return res.status(404).json({
        success: false,
        error: 'Schedule not found',
      });
    }

    res.json({
      success: true,
      data: schedule,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to pause schedule',
    });
  }
});

/**
 * POST /recurring/:id/resume
 * Resume a paused schedule
 */
router.post('/:id/resume', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const schedule = recurringRequestsService.resumeSchedule(id);

    if (!schedule) {
      return res.status(404).json({
        success: false,
        error: 'Schedule not found or not paused',
      });
    }

    res.json({
      success: true,
      data: schedule,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to resume schedule',
    });
  }
});

/**
 * POST /recurring/:id/cancel
 * Cancel a recurring schedule
 */
router.post('/:id/cancel', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const schedule = recurringRequestsService.cancelSchedule(id);

    if (!schedule) {
      return res.status(404).json({
        success: false,
        error: 'Schedule not found',
      });
    }

    res.json({
      success: true,
      data: schedule,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to cancel schedule',
    });
  }
});

/**
 * DELETE /recurring/:id
 * Delete a recurring schedule
 */
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const deleted = recurringRequestsService.deleteSchedule(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Schedule not found',
      });
    }

    res.json({
      success: true,
      message: 'Schedule deleted',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to delete schedule',
    });
  }
});

/**
 * GET /recurring/:id/upcoming
 * Get upcoming occurrences for a schedule
 */
router.get('/:id/upcoming', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const count = parseInt(req.query.count as string) || 5;

    const occurrences = recurringRequestsService.getUpcomingOccurrences(id, count);

    res.json({
      success: true,
      data: occurrences,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch upcoming occurrences',
    });
  }
});

/**
 * GET /recurring/:id/generated
 * Get generated requests for a schedule
 */
router.get('/:id/generated', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const requests = recurringRequestsService.getGeneratedRequests(id);

    res.json({
      success: true,
      data: requests,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch generated requests',
    });
  }
});

/**
 * GET /recurring/:id/projection
 * Get projected amount and occurrences
 */
router.get('/:id/projection', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const untilDate = req.query.until ? new Date(req.query.until as string) : undefined;

    const schedule = recurringRequestsService.getSchedule(id);
    if (!schedule) {
      return res.status(404).json({
        success: false,
        error: 'Schedule not found',
      });
    }

    const projection = recurringRequestsService.calculateProjectedAmount(schedule, untilDate);

    res.json({
      success: true,
      data: projection,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to calculate projection',
    });
  }
});

/**
 * POST /recurring/process
 * Process all due schedules (typically called by a cron job)
 */
router.post('/process', (req: Request, res: Response) => {
  try {
    const asOfDate = req.body.asOfDate ? new Date(req.body.asOfDate) : undefined;
    const generated = recurringRequestsService.processDueSchedules(asOfDate);

    res.json({
      success: true,
      data: {
        processed: generated.length,
        requests: generated,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to process due schedules',
    });
  }
});

/**
 * GET /recurring/due
 * Get schedules that are due for processing
 */
router.get('/due', (req: Request, res: Response) => {
  try {
    const asOfDate = req.query.asOf ? new Date(req.query.asOf as string) : undefined;
    const schedules = recurringRequestsService.getDueSchedules(asOfDate);

    res.json({
      success: true,
      data: schedules,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch due schedules',
    });
  }
});

/**
 * GET /recurring/patterns
 * Get available recurrence patterns
 */
router.get('/patterns', (req: Request, res: Response) => {
  const patterns: RecurrencePattern[] = ['daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'yearly'];
  
  res.json({
    success: true,
    data: patterns.map(p => ({
      value: p,
      label: recurringRequestsService.getPatternDisplayName(p),
    })),
  });
});

export default router;
