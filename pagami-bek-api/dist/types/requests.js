"use strict";
// Payment Request types
Object.defineProperty(exports, "__esModule", { value: true });
exports.RATE_LIMITS = exports.AMOUNT_LIMITS = void 0;
// Amount validation constants
exports.AMOUNT_LIMITS = {
    AWG: { min: 1, max: 10000 },
    USD: { min: 0.50, max: 5600 }
};
// Rate limiting constants  
exports.RATE_LIMITS = {
    createRequest: {
        maxRequests: 10,
        windowSeconds: 3600 // 10 requests per hour
    },
    sendReminder: {
        maxRequests: 5,
        windowSeconds: 86400 // 5 reminders per day
    }
};
//# sourceMappingURL=requests.js.map