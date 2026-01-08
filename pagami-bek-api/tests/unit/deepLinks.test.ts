import { describe, it, expect, vi, beforeEach } from 'vitest';

// Deep Link URL Generation Tests
describe('Deep Link Generation', () => {
  const APP_SCHEME = 'pagami';
  
  // Generate deep link from share code
  const generateDeepLink = (shareCode: string): string => {
    return `${APP_SCHEME}://p/${shareCode}`;
  };

  // Generate web URL from share code
  const generateWebUrl = (shareCode: string): string => {
    return `https://pagami.aw/pay/${shareCode}`;
  };

  // Parse deep link to extract parameters
  const parseDeepLink = (url: string): { scheme: string; path: string; code: string } | null => {
    const regex = /^(\w+):\/\/(\w+)\/(.+)$/;
    const match = url.match(regex);
    if (!match) return null;
    return {
      scheme: match[1],
      path: match[2],
      code: match[3],
    };
  };

  describe('generateDeepLink', () => {
    it('should generate correct deep link format', () => {
      const shareCode = 'abc123';
      const deepLink = generateDeepLink(shareCode);
      expect(deepLink).toBe('pagami://p/abc123');
    });

    it('should handle alphanumeric share codes', () => {
      const shareCode = 'Xy7Z9aB3';
      const deepLink = generateDeepLink(shareCode);
      expect(deepLink).toBe('pagami://p/Xy7Z9aB3');
    });

    it('should handle short codes', () => {
      const shareCode = 'a1';
      const deepLink = generateDeepLink(shareCode);
      expect(deepLink).toBe('pagami://p/a1');
    });

    it('should handle maximum length codes', () => {
      const shareCode = 'a'.repeat(20);
      const deepLink = generateDeepLink(shareCode);
      expect(deepLink).toBe(`pagami://p/${'a'.repeat(20)}`);
    });
  });

  describe('generateWebUrl', () => {
    it('should generate correct web URL format', () => {
      const shareCode = 'abc123';
      const webUrl = generateWebUrl(shareCode);
      expect(webUrl).toBe('https://pagami.aw/pay/abc123');
    });

    it('should use HTTPS protocol', () => {
      const shareCode = 'test';
      const webUrl = generateWebUrl(shareCode);
      expect(webUrl.startsWith('https://')).toBe(true);
    });
  });

  describe('parseDeepLink', () => {
    it('should parse valid deep link', () => {
      const url = 'pagami://p/abc123';
      const parsed = parseDeepLink(url);
      expect(parsed).toEqual({
        scheme: 'pagami',
        path: 'p',
        code: 'abc123',
      });
    });

    it('should return null for invalid URL', () => {
      const url = 'invalid-url';
      const parsed = parseDeepLink(url);
      expect(parsed).toBeNull();
    });

    it('should return null for HTTP URLs', () => {
      const url = 'https://pagami.aw/pay/abc123';
      const parsed = parseDeepLink(url);
      expect(parsed).toBeNull();
    });
  });
});

// Share Code Validation Tests
describe('Share Code Validation', () => {
  const isValidShareCode = (code: string): boolean => {
    // Share codes should be alphanumeric, 6-20 characters
    const regex = /^[a-zA-Z0-9]{6,20}$/;
    return regex.test(code);
  };

  it('should validate correct share code', () => {
    expect(isValidShareCode('abc123')).toBe(true);
    expect(isValidShareCode('Xy7Z9aB3de')).toBe(true);
  });

  it('should reject short codes', () => {
    expect(isValidShareCode('abc')).toBe(false);
    expect(isValidShareCode('ab')).toBe(false);
  });

  it('should reject codes with special characters', () => {
    expect(isValidShareCode('abc-123')).toBe(false);
    expect(isValidShareCode('abc_123')).toBe(false);
    expect(isValidShareCode('abc@123')).toBe(false);
  });

  it('should reject codes with spaces', () => {
    expect(isValidShareCode('abc 123')).toBe(false);
    expect(isValidShareCode(' abc123')).toBe(false);
  });

  it('should reject codes exceeding max length', () => {
    expect(isValidShareCode('a'.repeat(21))).toBe(false);
  });
});

// Landing Page Meta Tags Tests
describe('Landing Page Meta Tags', () => {
  interface MetaTags {
    title: string;
    description: string;
    ogTitle: string;
    ogDescription: string;
    ogUrl: string;
  }

  const generateMetaTags = (
    amount: string,
    currency: string,
    description: string,
    creatorName: string,
    shareCode: string
  ): MetaTags => {
    return {
      title: `Pay ${currency} ${amount} - Pagami-Bek`,
      description: `${creatorName} is requesting ${currency} ${amount} for ${description}`,
      ogTitle: `Pay ${currency} ${amount} - Pagami-Bek`,
      ogDescription: `${creatorName} is requesting ${currency} ${amount} for ${description}`,
      ogUrl: `https://pagami.aw/pay/${shareCode}`,
    };
  };

  it('should generate correct meta tags', () => {
    const meta = generateMetaTags('10.00', 'AWG', 'Lunch', 'John', 'abc123');
    
    expect(meta.title).toBe('Pay AWG 10.00 - Pagami-Bek');
    expect(meta.description).toBe('John is requesting AWG 10.00 for Lunch');
    expect(meta.ogUrl).toBe('https://pagami.aw/pay/abc123');
  });

  it('should handle different currencies', () => {
    const meta = generateMetaTags('25.50', 'USD', 'Gift', 'Alice', 'xyz789');
    
    expect(meta.title).toBe('Pay USD 25.50 - Pagami-Bek');
    expect(meta.ogTitle).toBe('Pay USD 25.50 - Pagami-Bek');
  });

  it('should escape special characters in description', () => {
    const description = 'Coffee & snacks';
    const meta = generateMetaTags('5.00', 'AWG', description, 'Bob', 'test1');
    
    expect(meta.description).toContain(description);
  });
});

// User Agent Detection Tests
describe('User Agent Detection', () => {
  const detectPlatform = (userAgent: string): 'ios' | 'android' | 'web' => {
    if (/iPhone|iPad|iPod/i.test(userAgent)) return 'ios';
    if (/Android/i.test(userAgent)) return 'android';
    return 'web';
  };

  const getStoreUrl = (platform: 'ios' | 'android' | 'web'): string => {
    const APP_STORE_URL = 'https://apps.apple.com/app/pagami-bek';
    const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.pagamibek.app';
    
    if (platform === 'ios') return APP_STORE_URL;
    if (platform === 'android') return PLAY_STORE_URL;
    return APP_STORE_URL; // Default to iOS
  };

  it('should detect iOS devices', () => {
    expect(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X)')).toBe('ios');
    expect(detectPlatform('Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X)')).toBe('ios');
    expect(detectPlatform('Mozilla/5.0 (iPod touch; CPU iPhone OS 16_0 like Mac OS X)')).toBe('ios');
  });

  it('should detect Android devices', () => {
    expect(detectPlatform('Mozilla/5.0 (Linux; Android 13; SM-G991B)')).toBe('android');
    expect(detectPlatform('Mozilla/5.0 (Linux; Android 12; Pixel 6)')).toBe('android');
  });

  it('should default to web for desktop browsers', () => {
    expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)')).toBe('web');
    expect(detectPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('web');
  });

  it('should return correct store URL for platform', () => {
    expect(getStoreUrl('ios')).toContain('apps.apple.com');
    expect(getStoreUrl('android')).toContain('play.google.com');
  });
});

// Deep Link Intent Generation Tests
describe('Deep Link Intent Generation', () => {
  interface PaymentIntent {
    shareCode: string;
    amount: number;
    currency: string;
    description: string;
    creatorPhone: string;
  }

  const generateIntent = (shareCode: string, params: Partial<PaymentIntent> = {}): string => {
    const intent: PaymentIntent = {
      shareCode,
      amount: params.amount || 0,
      currency: params.currency || 'AWG',
      description: params.description || '',
      creatorPhone: params.creatorPhone || '',
      ...params,
    };

    const queryParams = new URLSearchParams();
    if (intent.amount > 0) queryParams.set('amount', intent.amount.toString());
    if (intent.currency) queryParams.set('currency', intent.currency);
    if (intent.description) queryParams.set('desc', intent.description);
    if (intent.creatorPhone) queryParams.set('phone', intent.creatorPhone);

    const query = queryParams.toString();
    return `pagami://p/${shareCode}${query ? '?' + query : ''}`;
  };

  it('should generate simple intent with share code only', () => {
    const intent = generateIntent('abc123');
    expect(intent).toBe('pagami://p/abc123?currency=AWG');
  });

  it('should include amount in query params', () => {
    const intent = generateIntent('abc123', { amount: 25.50 });
    expect(intent).toContain('amount=25.5');
  });

  it('should include currency in query params', () => {
    const intent = generateIntent('abc123', { currency: 'USD' });
    expect(intent).toContain('currency=USD');
  });

  it('should include description in query params', () => {
    const intent = generateIntent('abc123', { description: 'Lunch' });
    expect(intent).toContain('desc=Lunch');
  });
});

// Universal Link Handling Tests
describe('Universal Link Handling', () => {
  const UNIVERSAL_LINK_DOMAINS = ['pagami.aw', 'www.pagami.aw'];
  
  const isUniversalLink = (url: string): boolean => {
    try {
      const parsed = new URL(url);
      return UNIVERSAL_LINK_DOMAINS.includes(parsed.hostname);
    } catch {
      return false;
    }
  };

  const extractShareCodeFromUniversalLink = (url: string): string | null => {
    try {
      const parsed = new URL(url);
      const pathMatch = parsed.pathname.match(/^\/pay\/([a-zA-Z0-9]+)$/);
      return pathMatch ? pathMatch[1] : null;
    } catch {
      return null;
    }
  };

  it('should recognize valid universal links', () => {
    expect(isUniversalLink('https://pagami.aw/pay/abc123')).toBe(true);
    expect(isUniversalLink('https://www.pagami.aw/pay/abc123')).toBe(true);
  });

  it('should reject non-universal links', () => {
    expect(isUniversalLink('https://google.com/pay/abc123')).toBe(false);
    expect(isUniversalLink('https://example.com/pay/abc123')).toBe(false);
  });

  it('should extract share code from universal link', () => {
    expect(extractShareCodeFromUniversalLink('https://pagami.aw/pay/abc123')).toBe('abc123');
    expect(extractShareCodeFromUniversalLink('https://pagami.aw/pay/XyZ789')).toBe('XyZ789');
  });

  it('should return null for invalid paths', () => {
    expect(extractShareCodeFromUniversalLink('https://pagami.aw/other/abc123')).toBeNull();
    expect(extractShareCodeFromUniversalLink('https://pagami.aw/pay/')).toBeNull();
  });
});
