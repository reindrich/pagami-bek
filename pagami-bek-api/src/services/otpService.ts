import crypto from 'crypto';
import bcrypt from 'bcrypt';

// OTP Configuration
const OTP_LENGTH = 6;
const OTP_EXPIRY_MINUTES = 5;
const OTP_MAX_ATTEMPTS = 3;
const PIN_MIN_LENGTH = 4;
const PIN_MAX_LENGTH = 6;
const SALT_ROUNDS = 12;

// Generate a secure random OTP
export function generateOtp(): string {
  // Generate cryptographically secure random number
  const min = Math.pow(10, OTP_LENGTH - 1);
  const max = Math.pow(10, OTP_LENGTH) - 1;
  const randomBytes = crypto.randomBytes(4);
  const randomNumber = randomBytes.readUInt32BE(0);
  const otp = (randomNumber % (max - min + 1)) + min;
  return otp.toString().padStart(OTP_LENGTH, '0');
}

// Hash OTP for storage
export async function hashOtp(otp: string): Promise<string> {
  return bcrypt.hash(otp, SALT_ROUNDS);
}

// Verify OTP against hash
export async function verifyOtp(otp: string, hash: string): Promise<boolean> {
  return bcrypt.compare(otp, hash);
}

// Calculate OTP expiry time
export function getOtpExpiryTime(): Date {
  return new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
}

// Check if OTP has expired
export function isOtpExpired(expiresAt: Date): boolean {
  return new Date() > expiresAt;
}

// Check if max attempts exceeded
export function isMaxAttemptsExceeded(attempts: number): boolean {
  return attempts >= OTP_MAX_ATTEMPTS;
}

// Hash PIN for storage
export async function hashPin(pin: string): Promise<string> {
  return bcrypt.hash(pin, SALT_ROUNDS);
}

// Verify PIN against hash
export async function verifyPin(pin: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pin, hash);
}

// Validate PIN format
export function validatePin(pin: string): { valid: boolean; error?: string } {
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
  const isSequential = (str: string): boolean => {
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
export function generateSecureToken(length: number = 32): string {
  return crypto.randomBytes(length).toString('hex');
}

// Hash token for storage
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export const config = {
  OTP_LENGTH,
  OTP_EXPIRY_MINUTES,
  OTP_MAX_ATTEMPTS,
  PIN_MIN_LENGTH,
  PIN_MAX_LENGTH,
};

export default {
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
  config,
};
