"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
exports.generateOtp = generateOtp;
exports.hashOtp = hashOtp;
exports.verifyOtp = verifyOtp;
exports.getOtpExpiryTime = getOtpExpiryTime;
exports.isOtpExpired = isOtpExpired;
exports.isMaxAttemptsExceeded = isMaxAttemptsExceeded;
exports.hashPin = hashPin;
exports.verifyPin = verifyPin;
exports.validatePin = validatePin;
exports.generateSecureToken = generateSecureToken;
exports.hashToken = hashToken;
const crypto_1 = __importDefault(require("crypto"));
const bcrypt_1 = __importDefault(require("bcrypt"));
// OTP Configuration
const OTP_LENGTH = 6;
const OTP_EXPIRY_MINUTES = 5;
const OTP_MAX_ATTEMPTS = 3;
const PIN_MIN_LENGTH = 4;
const PIN_MAX_LENGTH = 6;
const SALT_ROUNDS = 12;
// Generate a secure random OTP
function generateOtp() {
    // Generate cryptographically secure random number
    const min = Math.pow(10, OTP_LENGTH - 1);
    const max = Math.pow(10, OTP_LENGTH) - 1;
    const randomBytes = crypto_1.default.randomBytes(4);
    const randomNumber = randomBytes.readUInt32BE(0);
    const otp = (randomNumber % (max - min + 1)) + min;
    return otp.toString().padStart(OTP_LENGTH, '0');
}
// Hash OTP for storage
async function hashOtp(otp) {
    return bcrypt_1.default.hash(otp, SALT_ROUNDS);
}
// Verify OTP against hash
async function verifyOtp(otp, hash) {
    return bcrypt_1.default.compare(otp, hash);
}
// Calculate OTP expiry time
function getOtpExpiryTime() {
    return new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
}
// Check if OTP has expired
function isOtpExpired(expiresAt) {
    return new Date() > expiresAt;
}
// Check if max attempts exceeded
function isMaxAttemptsExceeded(attempts) {
    return attempts >= OTP_MAX_ATTEMPTS;
}
// Hash PIN for storage
async function hashPin(pin) {
    return bcrypt_1.default.hash(pin, SALT_ROUNDS);
}
// Verify PIN against hash
async function verifyPin(pin, hash) {
    return bcrypt_1.default.compare(pin, hash);
}
// Validate PIN format
function validatePin(pin) {
    if (!/^\d+$/.test(pin)) {
        return { valid: false, error: 'PIN must contain only digits' };
    }
    if (pin.length < PIN_MIN_LENGTH || pin.length > PIN_MAX_LENGTH) {
        return { valid: false, error: `PIN must be ${PIN_MIN_LENGTH}-${PIN_MAX_LENGTH} digits` };
    }
    // Check for simple patterns
    if (/^(.)\1+$/.test(pin)) {
        return { valid: false, error: 'PIN cannot be all the same digit' };
    }
    // Check for sequential patterns (1234, 4321)
    const isSequential = (str) => {
        const ascending = '0123456789';
        const descending = '9876543210';
        return ascending.includes(str) || descending.includes(str);
    };
    if (isSequential(pin)) {
        return { valid: false, error: 'PIN cannot be a sequential pattern' };
    }
    return { valid: true };
}
// Generate a secure random token
function generateSecureToken(length = 32) {
    return crypto_1.default.randomBytes(length).toString('hex');
}
// Hash token for storage
function hashToken(token) {
    return crypto_1.default.createHash('sha256').update(token).digest('hex');
}
exports.config = {
    OTP_LENGTH,
    OTP_EXPIRY_MINUTES,
    OTP_MAX_ATTEMPTS,
    PIN_MIN_LENGTH,
    PIN_MAX_LENGTH,
};
exports.default = {
    generateOtp,
    hashOtp,
    verifyOtp,
    getOtpExpiryTime,
    isOtpExpired,
    isMaxAttemptsExceeded,
    hashPin,
    verifyPin,
    validatePin,
    generateSecureToken,
    hashToken,
    config: exports.config,
};
//# sourceMappingURL=otpService.js.map