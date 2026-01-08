import { logger } from '../utils/logger';

export type SplitMethod = 'equal' | 'percentage' | 'exact' | 'shares';

export interface SplitParticipant {
  userId: number;
  name?: string;
  phone?: string;
  email?: string;
}

export interface SplitConfig {
  method: SplitMethod;
  participants: SplitParticipant[];
  // For percentage split: percentages must sum to 100
  percentages?: Record<number, number>; // userId -> percentage
  // For exact split: amounts must sum to total
  exactAmounts?: Record<number, number>; // userId -> amount
  // For shares split: amounts calculated by share ratio
  shares?: Record<number, number>; // userId -> number of shares
}

export interface SplitResult {
  participants: Array<{
    userId: number;
    name?: string;
    amount: number;
    percentage: number;
    isPayer?: boolean;
  }>;
  totalAmount: number;
  currency: string;
  splitMethod: SplitMethod;
}

export interface GroupExpense {
  id: string;
  title: string;
  description?: string;
  totalAmount: number;
  currency: string;
  paidByUserId: number;
  splitConfig: SplitConfig;
  splitResult: SplitResult;
  createdAt: Date;
  settledAt?: Date;
}

class GroupSplittingService {
  /**
   * Calculate split amounts based on the split method
   */
  calculateSplit(
    totalAmount: number,
    currency: string,
    config: SplitConfig
  ): SplitResult {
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

  /**
   * Equal split among all participants
   */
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
        // First participant gets any remainder from rounding
        amount: index === 0 ? baseAmount + remainder : baseAmount,
        percentage: Math.round((100 / count) * 100) / 100,
      })),
      totalAmount,
      currency,
      splitMethod: 'equal',
    };
  }

  /**
   * Split by percentage
   */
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
        // Last participant gets remainder to handle rounding
        amount = Math.round((totalAmount - allocatedAmount) * 100) / 100;
      } else {
        amount = Math.round((totalAmount * percentage / 100) * 100) / 100;
        allocatedAmount += amount;
      }

      return {
        userId: p.userId,
        name: p.name,
        amount,
        percentage,
      };
    });

    return {
      participants: results,
      totalAmount,
      currency,
      splitMethod: 'percentage',
    };
  }

  /**
   * Split by exact amounts
   */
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

  /**
   * Split by shares (e.g., 2 shares vs 1 share)
   */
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

    return {
      participants: results,
      totalAmount,
      currency,
      splitMethod: 'shares',
    };
  }

  /**
   * Validate split configuration
   */
  validateSplitConfig(config: SplitConfig): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!config.participants || config.participants.length === 0) {
      errors.push('At least one participant is required');
    }

    if (config.participants?.length > 50) {
      errors.push('Maximum 50 participants allowed');
    }

    // Check for duplicate user IDs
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

  /**
   * Calculate who owes whom after a group expense
   */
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

  /**
   * Simplify debts in a group (minimize transactions)
   */
  simplifyGroupDebts(
    debts: Array<{ fromUserId: number; toUserId: number; amount: number }>
  ): Array<{ fromUserId: number; toUserId: number; amount: number }> {
    // Calculate net balance for each user
    const balances: Record<number, number> = {};
    
    for (const debt of debts) {
      balances[debt.fromUserId] = (balances[debt.fromUserId] || 0) - debt.amount;
      balances[debt.toUserId] = (balances[debt.toUserId] || 0) + debt.amount;
    }

    // Separate into debtors (negative balance) and creditors (positive balance)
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

    // Sort by amount (largest first) for optimal matching
    debtors.sort((a, b) => b.amount - a.amount);
    creditors.sort((a, b) => b.amount - a.amount);

    // Match debtors to creditors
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

export const groupSplittingService = new GroupSplittingService();
