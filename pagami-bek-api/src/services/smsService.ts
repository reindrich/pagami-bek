// SMS Service - Twilio integration with development mock
// In production, this sends real SMS via Twilio
// In development, it logs OTPs to console

interface SendSmsResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

interface SmsService {
  sendOtp(phoneNumber: string, otp: string): Promise<SendSmsResult>;
  getLastOtp?(phoneNumber: string): string | undefined;
}

// Store last OTPs in memory for development testing
const devOtpStore: Map<string, string> = new Map();

// Development mock service - logs OTPs to console
class MockSmsService implements SmsService {
  async sendOtp(phoneNumber: string, otp: string): Promise<SendSmsResult> {
    // Store for dev testing
    devOtpStore.set(phoneNumber, otp);
    
    console.log('═'.repeat(50));
    console.log('📱 MOCK SMS SERVICE - OTP CODE');
    console.log('═'.repeat(50));
    console.log(`Phone: ${phoneNumber}`);
    console.log(`OTP Code: ${otp}`);
    console.log('═'.repeat(50));
    
    return {
      success: true,
      messageId: `mock-${Date.now()}`,
    };
  }
  
  getLastOtp(phoneNumber: string): string | undefined {
    return devOtpStore.get(phoneNumber);
  }
}

// Twilio production service
class TwilioSmsService implements SmsService {
  private accountSid: string;
  private authToken: string;
  private fromNumber: string;

  constructor() {
    this.accountSid = process.env.TWILIO_ACCOUNT_SID || '';
    this.authToken = process.env.TWILIO_AUTH_TOKEN || '';
    this.fromNumber = process.env.TWILIO_PHONE_NUMBER || '';

    if (!this.accountSid || !this.authToken || !this.fromNumber) {
      console.warn('⚠️  Twilio credentials not configured. SMS will not be sent.');
    }
  }

  async sendOtp(phoneNumber: string, otp: string): Promise<SendSmsResult> {
    if (!this.accountSid || !this.authToken || !this.fromNumber) {
      return {
        success: false,
        error: 'Twilio not configured',
      };
    }

    try {
      // Dynamic import to avoid issues if twilio isn't installed
      const twilio = await import('twilio');
      const client = twilio.default(this.accountSid, this.authToken);

      const message = await client.messages.create({
        body: `Your Pagami-Bek verification code is: ${otp}. Valid for 5 minutes.`,
        from: this.fromNumber,
        to: phoneNumber,
      });

      return {
        success: true,
        messageId: message.sid,
      };
    } catch (error) {
      console.error('Twilio SMS error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send SMS',
      };
    }
  }
}

// Factory function to get appropriate service
function createSmsService(): SmsService {
  if (process.env.NODE_ENV === 'production' && process.env.TWILIO_ACCOUNT_SID) {
    return new TwilioSmsService();
  }
  return new MockSmsService();
}

// Export singleton instance
export const smsService = createSmsService();

export async function sendOtp(phoneNumber: string, otp: string): Promise<SendSmsResult> {
  return smsService.sendOtp(phoneNumber, otp);
}

// Dev-only: Get last OTP for testing
export function getDevOtp(phoneNumber: string): string | undefined {
  if (process.env.NODE_ENV === 'production') {
    return undefined;
  }
  return (smsService as MockSmsService).getLastOtp?.(phoneNumber);
}

export default {
  sendOtp,
  getDevOtp,
};
