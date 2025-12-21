# Data Model: Authentication

**Feature:** User Authentication  
**Date:** 2025-12-20  
**Database:** PostgreSQL

---

## Entity Relationship Diagram

```
┌─────────────────────┐       ┌─────────────────────┐
│       users         │       │        otps         │
├─────────────────────┤       ├─────────────────────┤
│ id (PK)             │       │ id (PK)             │
│ phone_number (UQ)   │       │ phone_number        │
│ phone_verified      │       │ code_hash           │
│ pin_hash            │       │ attempts            │
│ display_name        │       │ expires_at          │
│ profile_photo_url   │       │ verified            │
│ biometrics_enabled  │       │ created_at          │
│ language            │       └─────────────────────┘
│ created_at          │
│ updated_at          │       ┌─────────────────────┐
│ last_login_at       │       │      sessions       │
└──────────┬──────────┘       ├─────────────────────┤
           │                  │ id (PK)             │
           │ 1:N              │ user_id (FK)────────┼──┐
           └──────────────────│ refresh_token_hash  │  │
                              │ device_info         │  │
                              │ ip_address          │  │
                              │ expires_at          │  │
                              │ created_at          │  │
                              └─────────────────────┘  │
                                                       │
                              ┌─────────────────────┐  │
                              │    login_attempts   │  │
                              ├─────────────────────┤  │
                              │ id (PK)             │  │
                              │ user_id (FK)────────┼──┘
                              │ success             │
                              │ ip_address          │
                              │ device_info         │
                              │ created_at          │
                              └─────────────────────┘
```

---

## Table Definitions

### users

Primary user account table.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, DEFAULT uuid_generate_v4() | Unique identifier |
| phone_number | VARCHAR(20) | UNIQUE, NOT NULL | E.164 format (+2975551234) |
| phone_verified | BOOLEAN | DEFAULT false | Phone verification status |
| pin_hash | VARCHAR(60) | NULL | bcrypt hash of 4-digit PIN |
| display_name | VARCHAR(100) | NULL | User's display name |
| profile_photo_url | VARCHAR(500) | NULL | URL to profile image |
| biometrics_enabled | BOOLEAN | DEFAULT false | Biometric auth enabled |
| language | VARCHAR(3) | DEFAULT 'pap' | Preferred language (pap/nl/en/es) |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Account creation time |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | Last update time |
| last_login_at | TIMESTAMPTZ | NULL | Last successful login |

**Indexes:**
- `idx_users_phone_number` on `phone_number`

---

### otps

One-time password storage for verification.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, DEFAULT uuid_generate_v4() | Unique identifier |
| phone_number | VARCHAR(20) | NOT NULL | Target phone number |
| code_hash | VARCHAR(60) | NOT NULL | bcrypt hash of 6-digit code |
| attempts | INTEGER | DEFAULT 0 | Verification attempts |
| expires_at | TIMESTAMPTZ | NOT NULL | Expiration timestamp |
| verified | BOOLEAN | DEFAULT false | Whether OTP was verified |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Creation time |

**Indexes:**
- `idx_otps_phone_number_expires` on `(phone_number, expires_at)`

**Cleanup:** Delete records where `expires_at < NOW() - INTERVAL '1 day'`

---

### sessions

Active user sessions for token management.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, DEFAULT uuid_generate_v4() | Unique identifier |
| user_id | UUID | FK → users(id), NOT NULL | Session owner |
| refresh_token_hash | VARCHAR(64) | NOT NULL | SHA256 hash of refresh token |
| device_info | VARCHAR(500) | NULL | Device/browser info |
| ip_address | VARCHAR(45) | NULL | IPv4 or IPv6 address |
| expires_at | TIMESTAMPTZ | NOT NULL | Session expiration |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Session creation time |

**Indexes:**
- `idx_sessions_user_id` on `user_id`
- `idx_sessions_refresh_token_hash` on `refresh_token_hash`
- `idx_sessions_expires_at` on `expires_at`

**Cascade:** DELETE sessions when user is deleted

---

### login_attempts

Audit log for login attempts (security monitoring).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, DEFAULT uuid_generate_v4() | Unique identifier |
| user_id | UUID | FK → users(id), NULL | Attempted user (NULL if not found) |
| phone_number | VARCHAR(20) | NOT NULL | Attempted phone number |
| success | BOOLEAN | NOT NULL | Whether login succeeded |
| failure_reason | VARCHAR(50) | NULL | Reason for failure |
| ip_address | VARCHAR(45) | NULL | Request IP |
| device_info | VARCHAR(500) | NULL | Device information |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Attempt timestamp |

**Indexes:**
- `idx_login_attempts_user_id_created` on `(user_id, created_at DESC)`
- `idx_login_attempts_ip_created` on `(ip_address, created_at DESC)`

**Retention:** Keep for 90 days, then archive/delete

---

## Prisma Schema

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id                String    @id @default(uuid())
  phoneNumber       String    @unique @map("phone_number")
  phoneVerified     Boolean   @default(false) @map("phone_verified")
  pinHash           String?   @map("pin_hash")
  displayName       String?   @map("display_name")
  profilePhotoUrl   String?   @map("profile_photo_url")
  biometricsEnabled Boolean   @default(false) @map("biometrics_enabled")
  language          String    @default("pap")
  createdAt         DateTime  @default(now()) @map("created_at")
  updatedAt         DateTime  @updatedAt @map("updated_at")
  lastLoginAt       DateTime? @map("last_login_at")

  sessions      Session[]
  loginAttempts LoginAttempt[]

  @@map("users")
}

model Otp {
  id          String   @id @default(uuid())
  phoneNumber String   @map("phone_number")
  codeHash    String   @map("code_hash")
  attempts    Int      @default(0)
  expiresAt   DateTime @map("expires_at")
  verified    Boolean  @default(false)
  createdAt   DateTime @default(now()) @map("created_at")

  @@index([phoneNumber, expiresAt])
  @@map("otps")
}

model Session {
  id               String   @id @default(uuid())
  userId           String   @map("user_id")
  refreshTokenHash String   @map("refresh_token_hash")
  deviceInfo       String?  @map("device_info")
  ipAddress        String?  @map("ip_address")
  expiresAt        DateTime @map("expires_at")
  createdAt        DateTime @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([refreshTokenHash])
  @@index([expiresAt])
  @@map("sessions")
}

model LoginAttempt {
  id            String   @id @default(uuid())
  userId        String?  @map("user_id")
  phoneNumber   String   @map("phone_number")
  success       Boolean
  failureReason String?  @map("failure_reason")
  ipAddress     String?  @map("ip_address")
  deviceInfo    String?  @map("device_info")
  createdAt     DateTime @default(now()) @map("created_at")

  user User? @relation(fields: [userId], references: [id], onDelete: SetNull)

  @@index([userId, createdAt(sort: Desc)])
  @@index([ipAddress, createdAt(sort: Desc)])
  @@map("login_attempts")
}
```

---

## TypeScript Interfaces

```typescript
// types/auth.ts

export interface User {
  id: string;
  phoneNumber: string;
  phoneVerified: boolean;
  displayName: string | null;
  profilePhotoUrl: string | null;
  biometricsEnabled: boolean;
  language: 'pap' | 'nl' | 'en' | 'es';
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt: Date | null;
}

export interface PublicUser {
  id: string;
  phoneNumber: string;
  displayName: string | null;
  profilePhotoUrl: string | null;
}

export interface OTP {
  id: string;
  phoneNumber: string;
  codeHash: string;
  attempts: number;
  expiresAt: Date;
  verified: boolean;
  createdAt: Date;
}

export interface Session {
  id: string;
  userId: string;
  refreshTokenHash: string;
  deviceInfo: string | null;
  ipAddress: string | null;
  expiresAt: Date;
  createdAt: Date;
}

export interface LoginAttempt {
  id: string;
  userId: string | null;
  phoneNumber: string;
  success: boolean;
  failureReason: string | null;
  ipAddress: string | null;
  deviceInfo: string | null;
  createdAt: Date;
}

// Token payload
export interface AccessTokenPayload {
  sub: string;        // user id
  phone: string;      // phone number
  iat: number;        // issued at
  exp: number;        // expiration
  jti: string;        // unique token id
}

export interface RefreshTokenPayload {
  sub: string;        // user id
  sid: string;        // session id
  iat: number;
  exp: number;
  jti: string;
}
```

---

## Redis Data Structures

### Rate Limiting Keys

```
# OTP request rate limit
rate:otp:request:{phone_number} = counter (TTL: 1 hour)

# OTP verify attempts
rate:otp:verify:{phone_number} = counter (TTL: 15 minutes)

# PIN attempt tracking
rate:pin:{user_id} = counter (TTL: 5 minutes)

# IP-based rate limiting
rate:ip:{ip_address} = counter (TTL: 1 minute)
```

### Lockout Keys

```
# Phone locked out from OTP
lockout:otp:{phone_number} = "1" (TTL: 15 minutes)

# User locked out from PIN
lockout:pin:{user_id} = "1" (TTL: 5 minutes)
```

---

## Migration SQL

```sql
-- migrations/001_auth_tables.sql

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone_number VARCHAR(20) UNIQUE NOT NULL,
  phone_verified BOOLEAN DEFAULT false,
  pin_hash VARCHAR(60),
  display_name VARCHAR(100),
  profile_photo_url VARCHAR(500),
  biometrics_enabled BOOLEAN DEFAULT false,
  language VARCHAR(3) DEFAULT 'pap',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_login_at TIMESTAMPTZ
);

CREATE INDEX idx_users_phone_number ON users(phone_number);

-- OTPs table
CREATE TABLE otps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone_number VARCHAR(20) NOT NULL,
  code_hash VARCHAR(60) NOT NULL,
  attempts INTEGER DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  verified BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_otps_phone_number_expires ON otps(phone_number, expires_at);

-- Sessions table
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_token_hash VARCHAR(64) NOT NULL,
  device_info VARCHAR(500),
  ip_address VARCHAR(45),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_refresh_token_hash ON sessions(refresh_token_hash);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);

-- Login attempts table
CREATE TABLE login_attempts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  phone_number VARCHAR(20) NOT NULL,
  success BOOLEAN NOT NULL,
  failure_reason VARCHAR(50),
  ip_address VARCHAR(45),
  device_info VARCHAR(500),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_login_attempts_user_id_created ON login_attempts(user_id, created_at DESC);
CREATE INDEX idx_login_attempts_ip_created ON login_attempts(ip_address, created_at DESC);

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();
```

---

*Data model for Pagami-Bek authentication feature*
