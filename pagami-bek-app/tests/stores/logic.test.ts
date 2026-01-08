// Mobile app logic tests
// Testing validation, formatting, and utility functions

describe('Phone Number Validation', () => {
  // Helper to validate phone format
  const isValidPhone = (phone: string): boolean => {
    const cleaned = phone.replace(/[\s\-\(\)\.]/g, '');
    // Aruba local
    if (/^[5679]\d{6}$/.test(cleaned)) return true;
    // Aruba with country code
    if (/^\+?297[5679]\d{6}$/.test(cleaned)) return true;
    // International E.164
    if (/^\+[1-9]\d{6,14}$/.test(cleaned)) return true;
    return false;
  };

  it('should validate Aruba local numbers', () => {
    expect(isValidPhone('5921234')).toBe(true);
    expect(isValidPhone('6001234')).toBe(true);
    expect(isValidPhone('7331234')).toBe(true);
    expect(isValidPhone('9881234')).toBe(true);
  });

  it('should validate Aruba numbers with country code', () => {
    expect(isValidPhone('+2975921234')).toBe(true);
    expect(isValidPhone('2975921234')).toBe(true);
  });

  it('should validate international numbers', () => {
    expect(isValidPhone('+14155551234')).toBe(true);
    expect(isValidPhone('+31612345678')).toBe(true);
  });

  it('should reject invalid numbers', () => {
    expect(isValidPhone('1234')).toBe(false);
    expect(isValidPhone('1234567')).toBe(false); // Starts with 1
  });
});

describe('OTP Validation', () => {
  const isValidOtp = (otp: string): boolean => {
    return /^\d{6}$/.test(otp);
  };

  it('should accept 6-digit OTP', () => {
    expect(isValidOtp('123456')).toBe(true);
    expect(isValidOtp('000000')).toBe(true);
  });

  it('should reject invalid OTP', () => {
    expect(isValidOtp('12345')).toBe(false);
    expect(isValidOtp('1234567')).toBe(false);
    expect(isValidOtp('abcdef')).toBe(false);
  });
});

describe('PIN Validation', () => {
  const isValidPin = (pin: string): boolean => {
    return /^\d{4,6}$/.test(pin);
  };

  it('should accept 4-6 digit PIN', () => {
    expect(isValidPin('1234')).toBe(true);
    expect(isValidPin('12345')).toBe(true);
    expect(isValidPin('123456')).toBe(true);
  });

  it('should reject invalid PIN', () => {
    expect(isValidPin('123')).toBe(false);
    expect(isValidPin('1234567')).toBe(false);
    expect(isValidPin('abcd')).toBe(false);
  });
});

describe('Currency Formatting', () => {
  const formatCurrency = (amount: number, currency: string): string => {
    return `${currency} ${amount.toFixed(2)}`;
  };

  it('should format AWG currency', () => {
    expect(formatCurrency(100, 'AWG')).toBe('AWG 100.00');
    expect(formatCurrency(99.5, 'AWG')).toBe('AWG 99.50');
  });

  it('should format USD currency', () => {
    expect(formatCurrency(50, 'USD')).toBe('USD 50.00');
  });

  it('should handle decimals', () => {
    expect(formatCurrency(10.999, 'AWG')).toBe('AWG 11.00');
    expect(formatCurrency(0.01, 'AWG')).toBe('AWG 0.01');
  });
});

describe('Amount Parsing', () => {
  const parseAmount = (input: string): number | null => {
    const cleaned = input.replace(/[^0-9.]/g, '');
    const num = parseFloat(cleaned);
    return isNaN(num) ? null : num;
  };

  it('should parse valid amounts', () => {
    expect(parseAmount('100')).toBe(100);
    expect(parseAmount('99.50')).toBe(99.5);
    expect(parseAmount('AWG 50.00')).toBe(50);
  });

  it('should return null for invalid amounts', () => {
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
  });
});

describe('Phone Masking', () => {
  const maskPhone = (phone: string): string => {
    if (phone.length < 4) return '***';
    const last4 = phone.slice(-4);
    const prefix = phone.slice(0, 4);
    return `${prefix}****${last4}`;
  };

  it('should mask phone numbers', () => {
    expect(maskPhone('+2975921234')).toBe('+297****1234');
  });

  it('should handle short numbers', () => {
    expect(maskPhone('12')).toBe('***');
  });
});

describe('Date Formatting', () => {
  const formatRelativeTime = (dateStr: string): string => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  it('should format recent times', () => {
    const now = new Date();
    expect(formatRelativeTime(now.toISOString())).toBe('just now');
    
    const fiveMinAgo = new Date(now.getTime() - 5 * 60000);
    expect(formatRelativeTime(fiveMinAgo.toISOString())).toBe('5m ago');
    
    const twoHoursAgo = new Date(now.getTime() - 2 * 3600000);
    expect(formatRelativeTime(twoHoursAgo.toISOString())).toBe('2h ago');
  });
});

describe('Payment Status', () => {
  type Status = 'pending' | 'paid' | 'cancelled' | 'expired';
  
  const getStatusColor = (status: Status): string => {
    switch (status) {
      case 'pending': return '#FFA500';
      case 'paid': return '#4CAF50';
      case 'cancelled': return '#F44336';
      case 'expired': return '#9E9E9E';
      default: return '#000000';
    }
  };

  const isActiveStatus = (status: Status): boolean => {
    return status === 'pending';
  };

  it('should return correct colors', () => {
    expect(getStatusColor('pending')).toBe('#FFA500');
    expect(getStatusColor('paid')).toBe('#4CAF50');
    expect(getStatusColor('cancelled')).toBe('#F44336');
    expect(getStatusColor('expired')).toBe('#9E9E9E');
  });

  it('should identify active status', () => {
    expect(isActiveStatus('pending')).toBe(true);
    expect(isActiveStatus('paid')).toBe(false);
    expect(isActiveStatus('cancelled')).toBe(false);
  });
});

describe('Split Amount Calculation', () => {
  const calculateSplit = (total: number, participants: number): number => {
    if (participants <= 0) return total;
    return Math.ceil((total / participants) * 100) / 100;
  };

  const calculateTip = (amount: number, tipPercent: number): number => {
    return Math.round(amount * tipPercent) / 100;
  };

  it('should split evenly', () => {
    expect(calculateSplit(100, 2)).toBe(50);
    expect(calculateSplit(100, 4)).toBe(25);
  });

  it('should round up for uneven splits', () => {
    expect(calculateSplit(100, 3)).toBe(33.34);
    expect(calculateSplit(10, 3)).toBe(3.34);
  });

  it('should calculate tip', () => {
    expect(calculateTip(100, 15)).toBe(15);
    expect(calculateTip(100, 20)).toBe(20);
    expect(calculateTip(50, 10)).toBe(5);
  });
});
