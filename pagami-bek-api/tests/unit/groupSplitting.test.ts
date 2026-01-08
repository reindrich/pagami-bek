import { describe, it, expect, beforeEach } from 'vitest';

// Mock the group splitting service inline for testing
type SplitMethod = 'equal' | 'percentage' | 'exact' | 'shares';

interface SplitParticipant {
  userId: number;
  name?: string;
}

interface SplitConfig {
  method: SplitMethod;
  participants: SplitParticipant[];
  percentages?: Record<number, number>;
  exactAmounts?: Record<number, number>;
  shares?: Record<number, number>;
}

interface SplitResult {
  participants: Array<{
    userId: number;
    name?: string;
    amount: number;
    percentage: number;
  }>;
  totalAmount: number;
  currency: string;
  splitMethod: SplitMethod;
}

// Service implementation for testing
class TestGroupSplittingService {
  calculateSplit(totalAmount: number, currency: string, config: SplitConfig): SplitResult {
    switch (config.method) {
      case 'equal':
        return this.calculateEqualSplit(totalAmount, currency, config.participants);
      case 'percentage':
        return this.calculatePercentageSplit(totalAmount, currency, config);
      case 'exact':
        return this.calculateExactSplit(totalAmount, currency, config);
      case 'shares':
        return this.calculateSharesSplit(totalAmount, currency, config);
      default:
        throw new Error(`Unknown split method: ${config.method}`);
    }
  }

  private calculateEqualSplit(
    totalAmount: number,
    currency: string,
    participants: SplitParticipant[]
  ): SplitResult {
    if (participants.length === 0) {
      throw new Error('At least one participant is required');
    }

    const count = participants.length;
    const baseAmount = Math.floor((totalAmount * 100) / count) / 100;
    const remainder = Math.round((totalAmount - baseAmount * count) * 100) / 100;

    return {
      participants: participants.map((p, index) => ({
        userId: p.userId,
        name: p.name,
        amount: index === 0 ? baseAmount + remainder : baseAmount,
        percentage: Math.round((100 / count) * 100) / 100,
      })),
      totalAmount,
      currency,
      splitMethod: 'equal',
    };
  }

  private calculatePercentageSplit(
    totalAmount: number,
    currency: string,
    config: SplitConfig
  ): SplitResult {
    if (!config.percentages) {
      throw new Error('Percentages are required for percentage split');
    }

    const totalPercentage = Object.values(config.percentages).reduce((sum, p) => sum + p, 0);
    if (Math.abs(totalPercentage - 100) > 0.01) {
      throw new Error(`Percentages must sum to 100, got ${totalPercentage}`);
    }

    let allocatedAmount = 0;
    const results = config.participants.map((p, index) => {
      const percentage = config.percentages![p.userId] || 0;
      let amount: number;
      
      if (index === config.participants.length - 1) {
        amount = Math.round((totalAmount - allocatedAmount) * 100) / 100;
      } else {
        amount = Math.round((totalAmount * percentage / 100) * 100) / 100;
        allocatedAmount += amount;
      }

      return { userId: p.userId, name: p.name, amount, percentage };
    });

    return { participants: results, totalAmount, currency, splitMethod: 'percentage' };
  }

  private calculateExactSplit(
    totalAmount: number,
    currency: string,
    config: SplitConfig
  ): SplitResult {
    if (!config.exactAmounts) {
      throw new Error('Exact amounts are required for exact split');
    }

    const totalExact = Object.values(config.exactAmounts).reduce((sum, a) => sum + a, 0);
    if (Math.abs(totalExact - totalAmount) > 0.01) {
      throw new Error(`Exact amounts must sum to ${totalAmount}, got ${totalExact}`);
    }

    return {
      participants: config.participants.map((p) => {
        const amount = config.exactAmounts![p.userId] || 0;
        return {
          userId: p.userId,
          name: p.name,
          amount,
          percentage: Math.round((amount / totalAmount) * 10000) / 100,
        };
      }),
      totalAmount,
      currency,
      splitMethod: 'exact',
    };
  }

  private calculateSharesSplit(
    totalAmount: number,
    currency: string,
    config: SplitConfig
  ): SplitResult {
    if (!config.shares) {
      throw new Error('Shares are required for shares split');
    }

    const totalShares = Object.values(config.shares).reduce((sum, s) => sum + s, 0);
    if (totalShares === 0) {
      throw new Error('Total shares must be greater than 0');
    }

    const valuePerShare = totalAmount / totalShares;
    let allocatedAmount = 0;

    const results = config.participants.map((p, index) => {
      const shares = config.shares![p.userId] || 0;
      let amount: number;
      
      if (index === config.participants.length - 1) {
        amount = Math.round((totalAmount - allocatedAmount) * 100) / 100;
      } else {
        amount = Math.round((valuePerShare * shares) * 100) / 100;
        allocatedAmount += amount;
      }

      return {
        userId: p.userId,
        name: p.name,
        amount,
        percentage: Math.round((shares / totalShares) * 10000) / 100,
      };
    });

    return { participants: results, totalAmount, currency, splitMethod: 'shares' };
  }

  validateSplitConfig(config: SplitConfig): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!config.participants || config.participants.length === 0) {
      errors.push('At least one participant is required');
    }

    if (config.participants?.length > 50) {
      errors.push('Maximum 50 participants allowed');
    }

    const userIds = config.participants?.map(p => p.userId) || [];
    const uniqueIds = new Set(userIds);
    if (userIds.length !== uniqueIds.size) {
      errors.push('Duplicate participant user IDs');
    }

    switch (config.method) {
      case 'percentage':
        if (!config.percentages) {
          errors.push('Percentages required for percentage split');
        } else {
          const total = Object.values(config.percentages).reduce((s, p) => s + p, 0);
          if (Math.abs(total - 100) > 0.01) {
            errors.push('Percentages must sum to 100');
          }
          Object.values(config.percentages).forEach(p => {
            if (p < 0 || p > 100) {
              errors.push('Percentage must be between 0 and 100');
            }
          });
        }
        break;

      case 'exact':
        if (!config.exactAmounts) {
          errors.push('Exact amounts required for exact split');
        } else {
          Object.values(config.exactAmounts).forEach(a => {
            if (a < 0) {
              errors.push('Exact amounts cannot be negative');
            }
          });
        }
        break;

      case 'shares':
        if (!config.shares) {
          errors.push('Shares required for shares split');
        } else {
          const totalShares = Object.values(config.shares).reduce((s, sh) => s + sh, 0);
          if (totalShares === 0) {
            errors.push('Total shares must be greater than 0');
          }
          Object.values(config.shares).forEach(s => {
            if (s < 0 || !Number.isInteger(s)) {
              errors.push('Shares must be non-negative integers');
            }
          });
        }
        break;
    }

    return { valid: errors.length === 0, errors };
  }

  calculateDebts(
    splitResult: SplitResult,
    payerUserId: number
  ): Array<{ fromUserId: number; toUserId: number; amount: number }> {
    const debts: Array<{ fromUserId: number; toUserId: number; amount: number }> = [];

    for (const participant of splitResult.participants) {
      if (participant.userId !== payerUserId && participant.amount > 0) {
        debts.push({
          fromUserId: participant.userId,
          toUserId: payerUserId,
          amount: participant.amount,
        });
      }
    }

    return debts;
  }

  simplifyGroupDebts(
    debts: Array<{ fromUserId: number; toUserId: number; amount: number }>
  ): Array<{ fromUserId: number; toUserId: number; amount: number }> {
    const balances: Record<number, number> = {};
    
    for (const debt of debts) {
      balances[debt.fromUserId] = (balances[debt.fromUserId] || 0) - debt.amount;
      balances[debt.toUserId] = (balances[debt.toUserId] || 0) + debt.amount;
    }

    const debtors: Array<{ userId: number; amount: number }> = [];
    const creditors: Array<{ userId: number; amount: number }> = [];

    for (const [userId, balance] of Object.entries(balances)) {
      const roundedBalance = Math.round(balance * 100) / 100;
      if (roundedBalance < -0.01) {
        debtors.push({ userId: parseInt(userId), amount: Math.abs(roundedBalance) });
      } else if (roundedBalance > 0.01) {
        creditors.push({ userId: parseInt(userId), amount: roundedBalance });
      }
    }

    debtors.sort((a, b) => b.amount - a.amount);
    creditors.sort((a, b) => b.amount - a.amount);

    const simplifiedDebts: Array<{ fromUserId: number; toUserId: number; amount: number }> = [];
    let debtorIndex = 0;
    let creditorIndex = 0;

    while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
      const debtor = debtors[debtorIndex];
      const creditor = creditors[creditorIndex];
      
      const settleAmount = Math.min(debtor.amount, creditor.amount);
      
      if (settleAmount > 0.01) {
        simplifiedDebts.push({
          fromUserId: debtor.userId,
          toUserId: creditor.userId,
          amount: Math.round(settleAmount * 100) / 100,
        });
      }

      debtor.amount -= settleAmount;
      creditor.amount -= settleAmount;

      if (debtor.amount < 0.01) debtorIndex++;
      if (creditor.amount < 0.01) creditorIndex++;
    }

    return simplifiedDebts;
  }
}

describe('Group Splitting Service', () => {
  let service: TestGroupSplittingService;

  beforeEach(() => {
    service = new TestGroupSplittingService();
  });

  describe('Equal Split', () => {
    it('should split equally among 2 participants', () => {
      const result = service.calculateSplit(100, 'EUR', {
        method: 'equal',
        participants: [
          { userId: 1, name: 'Alice' },
          { userId: 2, name: 'Bob' },
        ],
      });

      expect(result.splitMethod).toBe('equal');
      expect(result.totalAmount).toBe(100);
      expect(result.participants).toHaveLength(2);
      expect(result.participants[0].amount).toBe(50);
      expect(result.participants[1].amount).toBe(50);
    });

    it('should split equally among 3 participants with remainder', () => {
      const result = service.calculateSplit(100, 'EUR', {
        method: 'equal',
        participants: [
          { userId: 1, name: 'Alice' },
          { userId: 2, name: 'Bob' },
          { userId: 3, name: 'Charlie' },
        ],
      });

      expect(result.participants).toHaveLength(3);
      // First participant gets remainder
      expect(result.participants[0].amount).toBeCloseTo(33.34, 2);
      expect(result.participants[1].amount).toBeCloseTo(33.33, 2);
      expect(result.participants[2].amount).toBeCloseTo(33.33, 2);
      // Total should still be 100
      const total = result.participants.reduce((sum, p) => sum + p.amount, 0);
      expect(total).toBeCloseTo(100, 2);
    });

    it('should split equally among 4 participants', () => {
      const result = service.calculateSplit(100, 'EUR', {
        method: 'equal',
        participants: [
          { userId: 1 },
          { userId: 2 },
          { userId: 3 },
          { userId: 4 },
        ],
      });

      expect(result.participants).toHaveLength(4);
      result.participants.forEach(p => {
        expect(p.amount).toBe(25);
      });
    });

    it('should throw error for empty participants', () => {
      expect(() => {
        service.calculateSplit(100, 'EUR', {
          method: 'equal',
          participants: [],
        });
      }).toThrow('At least one participant is required');
    });

    it('should handle single participant', () => {
      const result = service.calculateSplit(100, 'EUR', {
        method: 'equal',
        participants: [{ userId: 1, name: 'Solo' }],
      });

      expect(result.participants).toHaveLength(1);
      expect(result.participants[0].amount).toBe(100);
      expect(result.participants[0].percentage).toBe(100);
    });

    it('should calculate correct percentages for equal split', () => {
      const result = service.calculateSplit(100, 'EUR', {
        method: 'equal',
        participants: [
          { userId: 1 },
          { userId: 2 },
        ],
      });

      expect(result.participants[0].percentage).toBe(50);
      expect(result.participants[1].percentage).toBe(50);
    });
  });

  describe('Percentage Split', () => {
    it('should split by percentage', () => {
      const result = service.calculateSplit(100, 'EUR', {
        method: 'percentage',
        participants: [
          { userId: 1, name: 'Alice' },
          { userId: 2, name: 'Bob' },
        ],
        percentages: { 1: 70, 2: 30 },
      });

      expect(result.splitMethod).toBe('percentage');
      expect(result.participants[0].amount).toBe(70);
      expect(result.participants[0].percentage).toBe(70);
      expect(result.participants[1].amount).toBe(30);
      expect(result.participants[1].percentage).toBe(30);
    });

    it('should handle uneven percentages', () => {
      const result = service.calculateSplit(100, 'EUR', {
        method: 'percentage',
        participants: [
          { userId: 1 },
          { userId: 2 },
          { userId: 3 },
        ],
        percentages: { 1: 33.33, 2: 33.33, 3: 33.34 },
      });

      const total = result.participants.reduce((sum, p) => sum + p.amount, 0);
      expect(total).toBe(100);
    });

    it('should throw error if percentages missing', () => {
      expect(() => {
        service.calculateSplit(100, 'EUR', {
          method: 'percentage',
          participants: [{ userId: 1 }],
        });
      }).toThrow('Percentages are required for percentage split');
    });

    it('should throw error if percentages do not sum to 100', () => {
      expect(() => {
        service.calculateSplit(100, 'EUR', {
          method: 'percentage',
          participants: [
            { userId: 1 },
            { userId: 2 },
          ],
          percentages: { 1: 50, 2: 40 },
        });
      }).toThrow('Percentages must sum to 100');
    });

    it('should handle 100% to single person', () => {
      const result = service.calculateSplit(250, 'EUR', {
        method: 'percentage',
        participants: [
          { userId: 1 },
          { userId: 2 },
        ],
        percentages: { 1: 100, 2: 0 },
      });

      expect(result.participants[0].amount).toBe(250);
      expect(result.participants[1].amount).toBe(0);
    });
  });

  describe('Exact Split', () => {
    it('should split by exact amounts', () => {
      const result = service.calculateSplit(100, 'EUR', {
        method: 'exact',
        participants: [
          { userId: 1, name: 'Alice' },
          { userId: 2, name: 'Bob' },
        ],
        exactAmounts: { 1: 75, 2: 25 },
      });

      expect(result.splitMethod).toBe('exact');
      expect(result.participants[0].amount).toBe(75);
      expect(result.participants[1].amount).toBe(25);
    });

    it('should calculate correct percentages for exact split', () => {
      const result = service.calculateSplit(200, 'EUR', {
        method: 'exact',
        participants: [
          { userId: 1 },
          { userId: 2 },
        ],
        exactAmounts: { 1: 150, 2: 50 },
      });

      expect(result.participants[0].percentage).toBe(75);
      expect(result.participants[1].percentage).toBe(25);
    });

    it('should throw error if exact amounts missing', () => {
      expect(() => {
        service.calculateSplit(100, 'EUR', {
          method: 'exact',
          participants: [{ userId: 1 }],
        });
      }).toThrow('Exact amounts are required for exact split');
    });

    it('should throw error if exact amounts do not match total', () => {
      expect(() => {
        service.calculateSplit(100, 'EUR', {
          method: 'exact',
          participants: [
            { userId: 1 },
            { userId: 2 },
          ],
          exactAmounts: { 1: 60, 2: 30 },
        });
      }).toThrow('Exact amounts must sum to 100');
    });

    it('should handle zero amounts for some participants', () => {
      const result = service.calculateSplit(100, 'EUR', {
        method: 'exact',
        participants: [
          { userId: 1 },
          { userId: 2 },
          { userId: 3 },
        ],
        exactAmounts: { 1: 100, 2: 0, 3: 0 },
      });

      expect(result.participants[0].amount).toBe(100);
      expect(result.participants[1].amount).toBe(0);
      expect(result.participants[2].amount).toBe(0);
    });
  });

  describe('Shares Split', () => {
    it('should split by shares', () => {
      const result = service.calculateSplit(100, 'EUR', {
        method: 'shares',
        participants: [
          { userId: 1, name: 'Alice' },
          { userId: 2, name: 'Bob' },
        ],
        shares: { 1: 2, 2: 1 },
      });

      expect(result.splitMethod).toBe('shares');
      // 2 shares out of 3 total = 66.67
      expect(result.participants[0].amount).toBeCloseTo(66.67, 1);
      // 1 share out of 3 total = 33.33
      expect(result.participants[1].amount).toBeCloseTo(33.33, 1);
    });

    it('should handle equal shares', () => {
      const result = service.calculateSplit(100, 'EUR', {
        method: 'shares',
        participants: [
          { userId: 1 },
          { userId: 2 },
        ],
        shares: { 1: 1, 2: 1 },
      });

      expect(result.participants[0].amount).toBe(50);
      expect(result.participants[1].amount).toBe(50);
    });

    it('should throw error if shares missing', () => {
      expect(() => {
        service.calculateSplit(100, 'EUR', {
          method: 'shares',
          participants: [{ userId: 1 }],
        });
      }).toThrow('Shares are required for shares split');
    });

    it('should throw error if total shares is zero', () => {
      expect(() => {
        service.calculateSplit(100, 'EUR', {
          method: 'shares',
          participants: [
            { userId: 1 },
            { userId: 2 },
          ],
          shares: { 1: 0, 2: 0 },
        });
      }).toThrow('Total shares must be greater than 0');
    });

    it('should calculate correct percentages for shares', () => {
      const result = service.calculateSplit(100, 'EUR', {
        method: 'shares',
        participants: [
          { userId: 1 },
          { userId: 2 },
        ],
        shares: { 1: 3, 2: 1 },
      });

      expect(result.participants[0].percentage).toBe(75);
      expect(result.participants[1].percentage).toBe(25);
    });

    it('should handle large share ratios', () => {
      const result = service.calculateSplit(1000, 'EUR', {
        method: 'shares',
        participants: [
          { userId: 1 },
          { userId: 2 },
        ],
        shares: { 1: 10, 2: 1 },
      });

      // 10/11 = ~909.09
      expect(result.participants[0].amount).toBeCloseTo(909.09, 1);
      // 1/11 = ~90.91
      expect(result.participants[1].amount).toBeCloseTo(90.91, 1);
    });
  });

  describe('Validation', () => {
    it('should validate valid equal split config', () => {
      const result = service.validateSplitConfig({
        method: 'equal',
        participants: [{ userId: 1 }, { userId: 2 }],
      });

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject empty participants', () => {
      const result = service.validateSplitConfig({
        method: 'equal',
        participants: [],
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('At least one participant is required');
    });

    it('should reject too many participants', () => {
      const participants = Array.from({ length: 51 }, (_, i) => ({ userId: i + 1 }));
      const result = service.validateSplitConfig({
        method: 'equal',
        participants,
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Maximum 50 participants allowed');
    });

    it('should reject duplicate user IDs', () => {
      const result = service.validateSplitConfig({
        method: 'equal',
        participants: [
          { userId: 1 },
          { userId: 1 },
        ],
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Duplicate participant user IDs');
    });

    it('should reject percentage split without percentages', () => {
      const result = service.validateSplitConfig({
        method: 'percentage',
        participants: [{ userId: 1 }],
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Percentages required for percentage split');
    });

    it('should reject percentages not summing to 100', () => {
      const result = service.validateSplitConfig({
        method: 'percentage',
        participants: [{ userId: 1 }, { userId: 2 }],
        percentages: { 1: 50, 2: 40 },
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Percentages must sum to 100');
    });

    it('should reject negative percentages', () => {
      const result = service.validateSplitConfig({
        method: 'percentage',
        participants: [{ userId: 1 }, { userId: 2 }],
        percentages: { 1: 110, 2: -10 },
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Percentage must be between 0 and 100');
    });

    it('should reject exact split without amounts', () => {
      const result = service.validateSplitConfig({
        method: 'exact',
        participants: [{ userId: 1 }],
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Exact amounts required for exact split');
    });

    it('should reject negative exact amounts', () => {
      const result = service.validateSplitConfig({
        method: 'exact',
        participants: [{ userId: 1 }, { userId: 2 }],
        exactAmounts: { 1: 100, 2: -10 },
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Exact amounts cannot be negative');
    });

    it('should reject shares split without shares', () => {
      const result = service.validateSplitConfig({
        method: 'shares',
        participants: [{ userId: 1 }],
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Shares required for shares split');
    });

    it('should reject zero total shares', () => {
      const result = service.validateSplitConfig({
        method: 'shares',
        participants: [{ userId: 1 }, { userId: 2 }],
        shares: { 1: 0, 2: 0 },
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Total shares must be greater than 0');
    });

    it('should reject non-integer shares', () => {
      const result = service.validateSplitConfig({
        method: 'shares',
        participants: [{ userId: 1 }, { userId: 2 }],
        shares: { 1: 1.5, 2: 1.5 },
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Shares must be non-negative integers');
    });
  });

  describe('Calculate Debts', () => {
    it('should calculate debts from split result', () => {
      const splitResult: SplitResult = {
        participants: [
          { userId: 1, name: 'Alice', amount: 50, percentage: 50 },
          { userId: 2, name: 'Bob', amount: 50, percentage: 50 },
        ],
        totalAmount: 100,
        currency: 'EUR',
        splitMethod: 'equal',
      };

      const debts = service.calculateDebts(splitResult, 1);

      expect(debts).toHaveLength(1);
      expect(debts[0]).toEqual({
        fromUserId: 2,
        toUserId: 1,
        amount: 50,
      });
    });

    it('should not include debt for the payer', () => {
      const splitResult: SplitResult = {
        participants: [
          { userId: 1, amount: 33.33, percentage: 33.33 },
          { userId: 2, amount: 33.33, percentage: 33.33 },
          { userId: 3, amount: 33.34, percentage: 33.34 },
        ],
        totalAmount: 100,
        currency: 'EUR',
        splitMethod: 'equal',
      };

      const debts = service.calculateDebts(splitResult, 1);

      expect(debts).toHaveLength(2);
      expect(debts.find(d => d.fromUserId === 1)).toBeUndefined();
    });

    it('should not include zero amount debts', () => {
      const splitResult: SplitResult = {
        participants: [
          { userId: 1, amount: 100, percentage: 100 },
          { userId: 2, amount: 0, percentage: 0 },
        ],
        totalAmount: 100,
        currency: 'EUR',
        splitMethod: 'exact',
      };

      const debts = service.calculateDebts(splitResult, 1);

      expect(debts).toHaveLength(0);
    });
  });

  describe('Simplify Group Debts', () => {
    it('should simplify circular debts', () => {
      // A owes B 50, B owes C 50, C owes A 50 -> should cancel out
      const debts = [
        { fromUserId: 1, toUserId: 2, amount: 50 },
        { fromUserId: 2, toUserId: 3, amount: 50 },
        { fromUserId: 3, toUserId: 1, amount: 50 },
      ];

      const simplified = service.simplifyGroupDebts(debts);

      expect(simplified).toHaveLength(0);
    });

    it('should simplify chain debts', () => {
      // A owes B 30, B owes C 30 -> A owes C 30
      const debts = [
        { fromUserId: 1, toUserId: 2, amount: 30 },
        { fromUserId: 2, toUserId: 3, amount: 30 },
      ];

      const simplified = service.simplifyGroupDebts(debts);

      expect(simplified).toHaveLength(1);
      expect(simplified[0].fromUserId).toBe(1);
      expect(simplified[0].toUserId).toBe(3);
      expect(simplified[0].amount).toBe(30);
    });

    it('should handle multiple debtors to single creditor', () => {
      const debts = [
        { fromUserId: 1, toUserId: 3, amount: 25 },
        { fromUserId: 2, toUserId: 3, amount: 25 },
      ];

      const simplified = service.simplifyGroupDebts(debts);

      // Both should still owe user 3
      expect(simplified.every(d => d.toUserId === 3)).toBe(true);
      const totalOwed = simplified.reduce((sum, d) => sum + d.amount, 0);
      expect(totalOwed).toBe(50);
    });

    it('should reduce complex debt network', () => {
      // Complex network with 4 people
      const debts = [
        { fromUserId: 1, toUserId: 2, amount: 10 },
        { fromUserId: 1, toUserId: 3, amount: 20 },
        { fromUserId: 2, toUserId: 3, amount: 15 },
        { fromUserId: 4, toUserId: 1, amount: 30 },
      ];

      const simplified = service.simplifyGroupDebts(debts);

      // Should have fewer transactions than original
      expect(simplified.length).toBeLessThanOrEqual(debts.length);
      
      // Net balances should be preserved
      // User 1: -10 -20 +30 = 0
      // User 2: +10 -15 = -5 (owes 5)
      // User 3: +20 +15 = +35 (owed 35)
      // User 4: -30 (owes 30)
      const totalToUser3 = simplified
        .filter(d => d.toUserId === 3)
        .reduce((sum, d) => sum + d.amount, 0);
      expect(totalToUser3).toBeCloseTo(35, 1);
    });

    it('should handle empty debts array', () => {
      const simplified = service.simplifyGroupDebts([]);
      expect(simplified).toHaveLength(0);
    });

    it('should handle single debt', () => {
      const debts = [{ fromUserId: 1, toUserId: 2, amount: 50 }];
      const simplified = service.simplifyGroupDebts(debts);

      expect(simplified).toHaveLength(1);
      expect(simplified[0]).toEqual(debts[0]);
    });
  });

  describe('Currency Handling', () => {
    it('should preserve currency in result', () => {
      const result = service.calculateSplit(100, 'USD', {
        method: 'equal',
        participants: [{ userId: 1 }, { userId: 2 }],
      });

      expect(result.currency).toBe('USD');
    });

    it('should work with different currencies', () => {
      const currencies = ['EUR', 'USD', 'GBP', 'JPY', 'CHF'];
      
      currencies.forEach(currency => {
        const result = service.calculateSplit(100, currency, {
          method: 'equal',
          participants: [{ userId: 1 }],
        });
        expect(result.currency).toBe(currency);
      });
    });
  });

  describe('Decimal Precision', () => {
    it('should handle amounts with many decimal places', () => {
      const result = service.calculateSplit(99.99, 'EUR', {
        method: 'equal',
        participants: [
          { userId: 1 },
          { userId: 2 },
          { userId: 3 },
        ],
      });

      // Total should still equal original amount
      const total = result.participants.reduce((sum, p) => sum + p.amount, 0);
      expect(total).toBeCloseTo(99.99, 2);
    });

    it('should round to 2 decimal places', () => {
      const result = service.calculateSplit(100, 'EUR', {
        method: 'percentage',
        participants: [
          { userId: 1 },
          { userId: 2 },
          { userId: 3 },
        ],
        percentages: { 1: 33.33, 2: 33.33, 3: 33.34 },
      });

      result.participants.forEach(p => {
        const decimalPlaces = (p.amount.toString().split('.')[1] || '').length;
        expect(decimalPlaces).toBeLessThanOrEqual(2);
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle very small amounts', () => {
      const result = service.calculateSplit(0.01, 'EUR', {
        method: 'equal',
        participants: [{ userId: 1 }, { userId: 2 }],
      });

      // One person gets 0.01, other gets 0
      const total = result.participants.reduce((sum, p) => sum + p.amount, 0);
      expect(total).toBe(0.01);
    });

    it('should handle very large amounts', () => {
      const result = service.calculateSplit(1000000, 'EUR', {
        method: 'equal',
        participants: [{ userId: 1 }, { userId: 2 }],
      });

      expect(result.participants[0].amount).toBe(500000);
      expect(result.participants[1].amount).toBe(500000);
    });

    it('should handle amount of zero', () => {
      const result = service.calculateSplit(0, 'EUR', {
        method: 'equal',
        participants: [{ userId: 1 }, { userId: 2 }],
      });

      result.participants.forEach(p => {
        expect(p.amount).toBe(0);
      });
    });

    it('should throw for unknown split method', () => {
      expect(() => {
        service.calculateSplit(100, 'EUR', {
          method: 'unknown' as SplitMethod,
          participants: [{ userId: 1 }],
        });
      }).toThrow('Unknown split method: unknown');
    });
  });
});
