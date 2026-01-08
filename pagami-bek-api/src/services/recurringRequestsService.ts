/**
 * Recurring Requests Service
 * Handles scheduled recurring payment requests
 */

export type RecurrencePattern = 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'yearly';
export type RecurringStatus = 'active' | 'paused' | 'completed' | 'cancelled';
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6; // Sunday = 0

export interface RecurringSchedule {
  id: string;
  userId: number;
  title: string;
  amount: number;
  currency: string;
  description?: string;
  recipientIds: number[];
  pattern: RecurrencePattern;
  startDate: Date;
  endDate?: Date;
  maxOccurrences?: number;
  occurrenceCount: number;
  dayOfWeek?: DayOfWeek;
  dayOfMonth?: number;
  monthOfYear?: number;
  status: RecurringStatus;
  nextOccurrence: Date;
  lastOccurrence?: Date;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateRecurringRequest {
  userId: number;
  title: string;
  amount: number;
  currency?: string;
  description?: string;
  recipientIds: number[];
  pattern: RecurrencePattern;
  startDate?: Date;
  endDate?: Date;
  maxOccurrences?: number;
  dayOfWeek?: DayOfWeek;
  dayOfMonth?: number;
  monthOfYear?: number;
  metadata?: Record<string, unknown>;
}

export interface GeneratedRequest {
  scheduleId: string;
  title: string;
  amount: number;
  currency: string;
  description?: string;
  recipientIds: number[];
  generatedAt: Date;
  dueDate: Date;
}

export interface ScheduleUpdate {
  title?: string;
  amount?: number;
  description?: string;
  recipientIds?: number[];
  endDate?: Date;
  maxOccurrences?: number;
  status?: RecurringStatus;
}

class RecurringRequestsService {
  private schedules: Map<string, RecurringSchedule> = new Map();
  private generatedRequests: GeneratedRequest[] = [];

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `rec-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }

  /**
   * Calculate next occurrence based on pattern
   */
  calculateNextOccurrence(
    fromDate: Date,
    pattern: RecurrencePattern,
    options?: {
      dayOfWeek?: DayOfWeek;
      dayOfMonth?: number;
      monthOfYear?: number;
    }
  ): Date {
    const next = new Date(fromDate);

    switch (pattern) {
      case 'daily':
        next.setDate(next.getDate() + 1);
        break;

      case 'weekly':
        next.setDate(next.getDate() + 7);
        if (options?.dayOfWeek !== undefined) {
          const currentDay = next.getDay();
          const targetDay = options.dayOfWeek;
          const daysToAdd = (targetDay - currentDay + 7) % 7;
          if (daysToAdd === 0 && next <= fromDate) {
            next.setDate(next.getDate() + 7);
          } else {
            next.setDate(next.getDate() - 7 + daysToAdd);
          }
        }
        break;

      case 'biweekly':
        next.setDate(next.getDate() + 14);
        break;

      case 'monthly':
        next.setMonth(next.getMonth() + 1);
        if (options?.dayOfMonth !== undefined) {
          const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
          next.setDate(Math.min(options.dayOfMonth, lastDay));
        }
        break;

      case 'quarterly':
        next.setMonth(next.getMonth() + 3);
        if (options?.dayOfMonth !== undefined) {
          const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
          next.setDate(Math.min(options.dayOfMonth, lastDay));
        }
        break;

      case 'yearly':
        next.setFullYear(next.getFullYear() + 1);
        if (options?.monthOfYear !== undefined) {
          next.setMonth(options.monthOfYear - 1);
        }
        if (options?.dayOfMonth !== undefined) {
          const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
          next.setDate(Math.min(options.dayOfMonth, lastDay));
        }
        break;
    }

    return next;
  }

  /**
   * Create a new recurring schedule
   */
  createSchedule(request: CreateRecurringRequest): RecurringSchedule {
    const id = this.generateId();
    const now = new Date();
    const startDate = request.startDate || now;

    // Calculate first occurrence
    let nextOccurrence = new Date(startDate);
    if (nextOccurrence <= now) {
      nextOccurrence = this.calculateNextOccurrence(now, request.pattern, {
        dayOfWeek: request.dayOfWeek,
        dayOfMonth: request.dayOfMonth,
        monthOfYear: request.monthOfYear,
      });
    }

    const schedule: RecurringSchedule = {
      id,
      userId: request.userId,
      title: request.title,
      amount: request.amount,
      currency: request.currency || 'EUR',
      description: request.description,
      recipientIds: request.recipientIds,
      pattern: request.pattern,
      startDate,
      endDate: request.endDate,
      maxOccurrences: request.maxOccurrences,
      occurrenceCount: 0,
      dayOfWeek: request.dayOfWeek,
      dayOfMonth: request.dayOfMonth,
      monthOfYear: request.monthOfYear,
      status: 'active',
      nextOccurrence,
      metadata: request.metadata,
      createdAt: now,
      updatedAt: now,
    };

    this.schedules.set(id, schedule);
    return schedule;
  }

  /**
   * Get schedule by ID
   */
  getSchedule(id: string): RecurringSchedule | undefined {
    return this.schedules.get(id);
  }

  /**
   * Get all schedules for a user
   */
  getUserSchedules(userId: number, status?: RecurringStatus): RecurringSchedule[] {
    const schedules = Array.from(this.schedules.values())
      .filter(s => s.userId === userId);
    
    if (status) {
      return schedules.filter(s => s.status === status);
    }
    return schedules;
  }

  /**
   * Update a schedule
   */
  updateSchedule(id: string, updates: ScheduleUpdate): RecurringSchedule | null {
    const schedule = this.schedules.get(id);
    if (!schedule) return null;

    const updated: RecurringSchedule = {
      ...schedule,
      ...updates,
      updatedAt: new Date(),
    };

    this.schedules.set(id, updated);
    return updated;
  }

  /**
   * Pause a schedule
   */
  pauseSchedule(id: string): RecurringSchedule | null {
    return this.updateSchedule(id, { status: 'paused' });
  }

  /**
   * Resume a paused schedule
   */
  resumeSchedule(id: string): RecurringSchedule | null {
    const schedule = this.schedules.get(id);
    if (!schedule || schedule.status !== 'paused') return null;

    // Recalculate next occurrence from now
    const nextOccurrence = this.calculateNextOccurrence(new Date(), schedule.pattern, {
      dayOfWeek: schedule.dayOfWeek,
      dayOfMonth: schedule.dayOfMonth,
      monthOfYear: schedule.monthOfYear,
    });

    return this.updateSchedule(id, {
      status: 'active',
    });
  }

  /**
   * Cancel a schedule
   */
  cancelSchedule(id: string): RecurringSchedule | null {
    return this.updateSchedule(id, { status: 'cancelled' });
  }

  /**
   * Delete a schedule
   */
  deleteSchedule(id: string): boolean {
    return this.schedules.delete(id);
  }

  /**
   * Process due schedules and generate payment requests
   */
  processDueSchedules(asOfDate?: Date): GeneratedRequest[] {
    const now = asOfDate || new Date();
    const generated: GeneratedRequest[] = [];

    for (const schedule of this.schedules.values()) {
      if (schedule.status !== 'active') continue;
      if (schedule.nextOccurrence > now) continue;
      
      // Check if schedule has ended
      if (schedule.endDate && schedule.nextOccurrence > schedule.endDate) {
        this.updateSchedule(schedule.id, { status: 'completed' });
        continue;
      }

      // Check max occurrences
      if (schedule.maxOccurrences && schedule.occurrenceCount >= schedule.maxOccurrences) {
        this.updateSchedule(schedule.id, { status: 'completed' });
        continue;
      }

      // Generate the request
      const request: GeneratedRequest = {
        scheduleId: schedule.id,
        title: schedule.title,
        amount: schedule.amount,
        currency: schedule.currency,
        description: schedule.description,
        recipientIds: [...schedule.recipientIds],
        generatedAt: now,
        dueDate: new Date(schedule.nextOccurrence),
      };

      generated.push(request);
      this.generatedRequests.push(request);

      // Update schedule
      const nextOccurrence = this.calculateNextOccurrence(
        schedule.nextOccurrence,
        schedule.pattern,
        {
          dayOfWeek: schedule.dayOfWeek,
          dayOfMonth: schedule.dayOfMonth,
          monthOfYear: schedule.monthOfYear,
        }
      );

      this.schedules.set(schedule.id, {
        ...schedule,
        occurrenceCount: schedule.occurrenceCount + 1,
        lastOccurrence: new Date(schedule.nextOccurrence),
        nextOccurrence,
        updatedAt: now,
      });
    }

    return generated;
  }

  /**
   * Get upcoming occurrences for a schedule
   */
  getUpcomingOccurrences(id: string, count: number = 5): Date[] {
    const schedule = this.schedules.get(id);
    if (!schedule || schedule.status !== 'active') return [];

    const occurrences: Date[] = [];
    let currentDate = new Date(schedule.nextOccurrence);

    for (let i = 0; i < count; i++) {
      // Check end conditions
      if (schedule.endDate && currentDate > schedule.endDate) break;
      if (schedule.maxOccurrences && 
          schedule.occurrenceCount + i >= schedule.maxOccurrences) break;

      occurrences.push(new Date(currentDate));
      currentDate = this.calculateNextOccurrence(currentDate, schedule.pattern, {
        dayOfWeek: schedule.dayOfWeek,
        dayOfMonth: schedule.dayOfMonth,
        monthOfYear: schedule.monthOfYear,
      });
    }

    return occurrences;
  }

  /**
   * Get schedules that are due for processing
   */
  getDueSchedules(asOfDate?: Date): RecurringSchedule[] {
    const now = asOfDate || new Date();
    return Array.from(this.schedules.values())
      .filter(s => s.status === 'active' && s.nextOccurrence <= now);
  }

  /**
   * Get generated requests for a schedule
   */
  getGeneratedRequests(scheduleId: string): GeneratedRequest[] {
    return this.generatedRequests.filter(r => r.scheduleId === scheduleId);
  }

  /**
   * Calculate total projected amount for a schedule
   */
  calculateProjectedAmount(
    schedule: RecurringSchedule,
    untilDate?: Date
  ): { totalAmount: number; occurrences: number } {
    const endDate = untilDate || schedule.endDate;
    if (!endDate && !schedule.maxOccurrences) {
      return { totalAmount: schedule.amount, occurrences: 1 };
    }

    let occurrences = 0;
    let currentDate = new Date(schedule.nextOccurrence);

    while (true) {
      if (endDate && currentDate > endDate) break;
      if (schedule.maxOccurrences && 
          schedule.occurrenceCount + occurrences >= schedule.maxOccurrences) break;
      if (occurrences >= 100) break; // Safety limit

      occurrences++;
      currentDate = this.calculateNextOccurrence(currentDate, schedule.pattern, {
        dayOfWeek: schedule.dayOfWeek,
        dayOfMonth: schedule.dayOfMonth,
        monthOfYear: schedule.monthOfYear,
      });
    }

    return {
      totalAmount: Math.round(schedule.amount * occurrences * 100) / 100,
      occurrences,
    };
  }

  /**
   * Get pattern display name
   */
  getPatternDisplayName(pattern: RecurrencePattern): string {
    const names: Record<RecurrencePattern, string> = {
      daily: 'Daily',
      weekly: 'Weekly',
      biweekly: 'Every 2 weeks',
      monthly: 'Monthly',
      quarterly: 'Every 3 months',
      yearly: 'Yearly',
    };
    return names[pattern];
  }

  /**
   * Get human-readable schedule description
   */
  getScheduleDescription(schedule: RecurringSchedule): string {
    const patternName = this.getPatternDisplayName(schedule.pattern);
    let desc = `${patternName}`;

    if (schedule.dayOfWeek !== undefined) {
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      desc += ` on ${days[schedule.dayOfWeek]}`;
    }

    if (schedule.dayOfMonth !== undefined) {
      desc += ` on day ${schedule.dayOfMonth}`;
    }

    if (schedule.monthOfYear !== undefined) {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      desc += ` in ${months[schedule.monthOfYear - 1]}`;
    }

    return desc;
  }

  /**
   * Validate schedule configuration
   */
  validateSchedule(request: CreateRecurringRequest): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!request.title || request.title.trim().length === 0) {
      errors.push('Title is required');
    }

    if (request.amount <= 0) {
      errors.push('Amount must be greater than 0');
    }

    if (!request.recipientIds || request.recipientIds.length === 0) {
      errors.push('At least one recipient is required');
    }

    if (request.dayOfMonth !== undefined && (request.dayOfMonth < 1 || request.dayOfMonth > 31)) {
      errors.push('Day of month must be between 1 and 31');
    }

    if (request.monthOfYear !== undefined && (request.monthOfYear < 1 || request.monthOfYear > 12)) {
      errors.push('Month of year must be between 1 and 12');
    }

    if (request.endDate && request.startDate && request.endDate < request.startDate) {
      errors.push('End date must be after start date');
    }

    if (request.maxOccurrences !== undefined && request.maxOccurrences < 1) {
      errors.push('Max occurrences must be at least 1');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Clear all schedules (for testing)
   */
  clearAll(): void {
    this.schedules.clear();
    this.generatedRequests = [];
  }
}

export const recurringRequestsService = new RecurringRequestsService();
export default recurringRequestsService;
