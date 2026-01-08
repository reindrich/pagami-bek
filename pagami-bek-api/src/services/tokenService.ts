import jwt from 'jsonwebtoken';

// Token configuration
const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY_DAYS = 30;

interface TokenPayload {
  userId: string;
  sessionId: string;
  type: 'access' | 'refresh';
}

interface AccessTokenPayload extends TokenPayload {
  type: 'access';
}

interface RefreshTokenPayload extends TokenPayload {
  type: 'refresh';
}

function getJwtSecret(): string {
  const secret = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required');
  }
  return secret;
}

function getRefreshSecret(): string {
  const secret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required');
  }
  return secret;
}

// Generate access token
export function generateAccessToken(userId: string, sessionId: string): string {
  const payload: AccessTokenPayload = {
    userId,
    sessionId,
    type: 'access',
  };
  
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: ACCESS_TOKEN_EXPIRY,
    issuer: 'pagami-bek',
    audience: 'pagami-bek-app',
  });
}

// Generate refresh token
export function generateRefreshToken(userId: string, sessionId: string): string {
  const payload: RefreshTokenPayload = {
    userId,
    sessionId,
    type: 'refresh',
  };
  
  return jwt.sign(payload, getRefreshSecret(), {
    expiresIn: `${REFRESH_TOKEN_EXPIRY_DAYS}d`,
    issuer: 'pagami-bek',
    audience: 'pagami-bek-app',
  });
}

// Verify access token
export function verifyAccessToken(token: string): AccessTokenPayload | null {
  try {
    const payload = jwt.verify(token, getJwtSecret(), {
      issuer: 'pagami-bek',
      audience: 'pagami-bek-app',
    }) as AccessTokenPayload;
    
    if (payload.type !== 'access') {
      return null;
    }
    
    return payload;
  } catch {
    return null;
  }
}

// Verify refresh token
export function verifyRefreshToken(token: string): RefreshTokenPayload | null {
  try {
    const payload = jwt.verify(token, getRefreshSecret(), {
      issuer: 'pagami-bek',
      audience: 'pagami-bek-app',
    }) as RefreshTokenPayload;
    
    if (payload.type !== 'refresh') {
      return null;
    }
    
    return payload;
  } catch {
    return null;
  }
}

// Decode token without verification (for debugging)
export function decodeToken(token: string): TokenPayload | null {
  try {
    return jwt.decode(token) as TokenPayload;
  } catch {
    return null;
  }
}

// Get token expiry as Date
export function getRefreshTokenExpiry(): Date {
  return new Date(Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
}

export const config = {
  ACCESS_TOKEN_EXPIRY,
  REFRESH_TOKEN_EXPIRY_DAYS,
};

export default {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  decodeToken,
  getRefreshTokenExpiry,
  config,
};
