"use strict";
// SMS Service - Twilio integration with development mock
// In production, this sends real SMS via Twilio
// In development, it logs OTPs to console
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.smsService = void 0;
exports.sendOtp = sendOtp;
exports.getDevOtp = getDevOtp;
// Store last OTPs in memory for development testing
const devOtpStore = new Map();
// Development mock service - logs OTPs to console
class MockSmsService {
    async sendOtp(phoneNumber, otp) {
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
    getLastOtp(phoneNumber) {
        return devOtpStore.get(phoneNumber);
    }
}
// Twilio production service
class TwilioSmsService {
    accountSid;
    authToken;
    fromNumber;
    constructor() {
        this.accountSid = process.env.TWILIO_ACCOUNT_SID || '';
        this.authToken = process.env.TWILIO_AUTH_TOKEN || '';
        this.fromNumber = process.env.TWILIO_PHONE_NUMBER || '';
        if (!this.accountSid || !this.authToken || !this.fromNumber) {
            console.warn('⚠️  Twilio credentials not configured. SMS will not be sent.');
        }
    }
    async sendOtp(phoneNumber, otp) {
        if (!this.accountSid || !this.authToken || !this.fromNumber) {
            return {
                success: false,
                error: 'Twilio not configured',
            };
        }
        try {
            // Dynamic import to avoid issues if twilio isn't installed
            const twilio = await Promise.resolve().then(() => __importStar(require('twilio')));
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
        }
        catch (error) {
            console.error('Twilio SMS error:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to send SMS',
            };
        }
    }
}
// Factory function to get appropriate service
function createSmsService() {
    if (process.env.NODE_ENV === 'production' && process.env.TWILIO_ACCOUNT_SID) {
        return new TwilioSmsService();
    }
    return new MockSmsService();
}
// Export singleton instance
exports.smsService = createSmsService();
async function sendOtp(phoneNumber, otp) {
    return exports.smsService.sendOtp(phoneNumber, otp);
}
// Dev-only: Get last OTP for testing
function getDevOtp(phoneNumber) {
    if (process.env.NODE_ENV === 'production') {
        return undefined;
    }
    return exports.smsService.getLastOtp?.(phoneNumber);
}
exports.default = {
    sendOtp,
    getDevOtp,
};
//# sourceMappingURL=smsService.js.map