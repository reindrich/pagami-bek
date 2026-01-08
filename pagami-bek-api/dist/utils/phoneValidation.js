"use strict";
// Phone number validation and formatting
// Supports Aruba (+297) and international numbers
Object.defineProperty(exports, "__esModule", { value: true });
exports.validatePhoneNumber = validatePhoneNumber;
exports.isArubaNumber = isArubaNumber;
exports.formatForDisplay = formatForDisplay;
exports.maskPhoneNumber = maskPhoneNumber;
// Aruba country code
const ARUBA_COUNTRY_CODE = '+297';
const ARUBA_PHONE_LENGTH = 7; // Local number length
// Clean phone number (remove spaces, dashes, etc.)
function cleanNumber(phone) {
    return phone.replace(/[\s\-\(\)\.]/g, '');
}
// Validate and format phone number
function validatePhoneNumber(phone) {
    const cleaned = cleanNumber(phone);
    // Check for empty input
    if (!cleaned) {
        return { valid: false, error: 'Phone number is required' };
    }
    // Check for valid characters
    if (!/^\+?\d+$/.test(cleaned)) {
        return { valid: false, error: 'Phone number contains invalid characters' };
    }
    // Handle Aruba local numbers (7 digits starting with 5, 6, 7, or 9)
    if (/^[5679]\d{6}$/.test(cleaned)) {
        return {
            valid: true,
            formatted: `${ARUBA_COUNTRY_CODE}${cleaned}`,
        };
    }
    // Handle Aruba numbers with country code
    if (/^297[5679]\d{6}$/.test(cleaned)) {
        return {
            valid: true,
            formatted: `+${cleaned}`,
        };
    }
    if (/^\+297[5679]\d{6}$/.test(cleaned)) {
        return {
            valid: true,
            formatted: cleaned,
        };
    }
    // Handle international numbers (E.164 format)
    if (/^\+[1-9]\d{6,14}$/.test(cleaned)) {
        return {
            valid: true,
            formatted: cleaned,
        };
    }
    // Try to handle without + prefix
    if (/^[1-9]\d{7,14}$/.test(cleaned)) {
        return {
            valid: true,
            formatted: `+${cleaned}`,
        };
    }
    return {
        valid: false,
        error: 'Invalid phone number format. Use international format (+297XXXXXXX) or local Aruba number (XXXXXXX)'
    };
}
// Check if phone is Aruba number
function isArubaNumber(phone) {
    const cleaned = cleanNumber(phone);
    return cleaned.startsWith('+297') || cleaned.startsWith('297');
}
// Format phone for display (with spaces)
function formatForDisplay(phone) {
    const cleaned = cleanNumber(phone);
    // Aruba format: +297 XXX XXXX
    if (cleaned.startsWith('+297') && cleaned.length === 11) {
        return `+297 ${cleaned.slice(4, 7)} ${cleaned.slice(7)}`;
    }
    // General format: break into groups
    if (cleaned.startsWith('+')) {
        return cleaned;
    }
    return phone;
}
// Mask phone number for privacy (e.g., +297 *** **34)
function maskPhoneNumber(phone) {
    const cleaned = cleanNumber(phone);
    if (cleaned.length < 4) {
        return '***';
    }
    const lastDigits = cleaned.slice(-2);
    const prefix = cleaned.startsWith('+') ? cleaned.slice(0, 4) : cleaned.slice(0, 3);
    const maskedLength = cleaned.length - prefix.length - 2;
    return `${prefix} ${'*'.repeat(maskedLength)}${lastDigits}`;
}
exports.default = {
    validatePhoneNumber,
    isArubaNumber,
    formatForDisplay,
    maskPhoneNumber,
};
//# sourceMappingURL=phoneValidation.js.map