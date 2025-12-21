# Feature Specification: User Authentication

**Version:** 1.0.0  
**Created:** 2025-12-20  
**Last Updated:** 2025-12-20  
**Status:** Draft  
**Branch:** `feature/authentication`

## Overview

### Purpose
Provide secure user registration, login, and session management for Pagami-Bek users. This is the foundational feature that enables all other functionality by establishing user identity and protecting user data.

### Scope
This specification covers:
- Phone number registration and verification (OTP)
- PIN creation and authentication
- Biometric authentication (Face ID / Touch ID / Fingerprint)
- Session management and secure token storage
- Profile creation and management
- Account recovery

Out of scope:
- Social login (Google, Apple, Facebook)
- Email-based authentication
- Two-factor authentication beyond phone verification

### Success Criteria
- Users can register with Aruban phone number in under 2 minutes
- OTP delivery rate > 95%
- Login time < 3 seconds (biometric) / < 10 seconds (PIN)
- Zero security incidents related to authentication
- App store compliance for both iOS and Android

## Requirements

### Functional Requirements

#### FR-1: Phone Number Registration
| ID | Requirement |
|----|-------------|
| FR-1.1 | User can enter phone number with Aruba country code (+297) pre-selected |
| FR-1.2 | System validates phone number format (7 digits for Aruba) |
| FR-1.3 | System sends 6-digit OTP via SMS |
| FR-1.4 | OTP expires after 5 minutes |
| FR-1.5 | User can request new OTP after 60 seconds |
| FR-1.6 | Maximum 5 OTP attempts before temporary lockout (15 minutes) |
| FR-1.7 | System detects if phone number already registered |

#### FR-2: PIN Setup & Authentication
| ID | Requirement |
|----|-------------|
| FR-2.1 | User must create 4-digit PIN after phone verification |
| FR-2.2 | System rejects weak PINs (1234, 0000, repeated digits, sequential) |
| FR-2.3 | User must confirm PIN by entering twice |
| FR-2.4 | PIN required for app login when biometrics unavailable |
| FR-2.5 | Maximum 5 incorrect PIN attempts before lockout (5 minutes) |
| FR-2.6 | After 10 failed attempts, require phone re-verification |

#### FR-3: Biometric Authentication
| ID | Requirement |
|----|-------------|
| FR-3.1 | Prompt user to enable biometrics after PIN setup |
| FR-3.2 | Support Face ID (iOS) and Face Unlock (Android) |
| FR-3.3 | Support Touch ID (iOS) and Fingerprint (Android) |
| FR-3.4 | Fallback to PIN if biometric fails 3 times |
| FR-3.5 | User can enable/disable biometrics in settings |
| FR-3.6 | Biometrics required after app is backgrounded > 5 minutes |

#### FR-4: Profile Management
| ID | Requirement |
|----|-------------|
| FR-4.1 | User can set display name (required) |
| FR-4.2 | User can upload profile photo (optional) |
| FR-4.3 | User can update display name |
| FR-4.4 | Phone number displayed but not editable (requires re-verification) |
| FR-4.5 | User can view and manage linked payment methods (future) |

#### FR-5: Session Management
| ID | Requirement |
|----|-------------|
| FR-5.1 | Access token expires after 15 minutes |
| FR-5.2 | Refresh token expires after 30 days |
| FR-5.3 | Automatic token refresh when access token expires |
| FR-5.4 | Full re-authentication required after refresh token expires |
| FR-5.5 | User can manually logout (clears all tokens) |
| FR-5.6 | Logout from all devices option available |

#### FR-6: Account Recovery
| ID | Requirement |
|----|-------------|
| FR-6.1 | User can reset PIN via phone verification |
| FR-6.2 | Account recovery resets biometric settings |
| FR-6.3 | User notified via SMS when PIN is reset |

### Non-Functional Requirements

| ID | Category | Requirement |
|----|----------|-------------|
| NFR-1 | Performance | OTP delivery within 30 seconds |
| NFR-2 | Performance | Authentication response < 500ms |
| NFR-3 | Availability | Authentication service 99.9% uptime |
| NFR-4 | Security | All API communications over HTTPS/TLS 1.3 |
| NFR-5 | Security | PIN stored as salted hash (bcrypt) |
| NFR-6 | Security | Tokens stored in iOS Keychain / Android Keystore |
| NFR-7 | Security | Certificate pinning on all auth endpoints |
| NFR-8 | Compliance | GDPR-compliant data handling |
| NFR-9 | Scalability | Support 10,000 concurrent authentications |
| NFR-10 | Localization | UI in Papiamento, Dutch, English, Spanish |

### Constitution Alignment

| Principle | Alignment |
|-----------|-----------|
| **Quality First** | Comprehensive input validation, thorough error handling, 80%+ test coverage for auth flows |
| **User-Centric Design** | Simple 3-step registration, biometric convenience, clear error messages in local languages |
| **Security by Design** | Secure token storage, certificate pinning, rate limiting, encryption at rest and in transit |
| **Performance Excellence** | Sub-second authentication, efficient token refresh, minimal battery impact |
| **Maintainability** | Modular auth service, well-documented API contracts, separation of concerns |

## Technical Design

### Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        Mobile App (Expo)                        │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐ │
│  │   Screens   │  │   Hooks     │  │      Services           │ │
│  ├─────────────┤  ├─────────────┤  ├─────────────────────────┤ │
│  │ • Welcome   │  │ • useAuth   │  │ • AuthService           │ │
│  │ • Phone     │  │ • useOTP    │  │ • BiometricService      │ │
│  │ • OTP       │  │ • useBio    │  │ • SecureStorageService  │ │
│  │ • PIN Setup │  │ • useUser   │  │ • APIClient             │ │
│  │ • Profile   │  │             │  │                         │ │
│  │ • Login     │  │             │  │                         │ │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘ │
│                              │                                  │
│                    ┌─────────┴─────────┐                       │
│                    │  Secure Storage   │                       │
│                    │  (Keychain/Store) │                       │
│                    └───────────────────┘                       │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ HTTPS (Certificate Pinned)
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        Backend API                              │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐  ┌──────────────────┐                    │
│  │  Auth Controller │  │  User Controller │                    │
│  └────────┬─────────┘  └────────┬─────────┘                    │
│           │                     │                               │
│  ┌────────┴─────────────────────┴─────────┐                    │
│  │            Auth Service                 │                    │
│  └────────┬─────────────────────┬─────────┘                    │
│           │                     │                               │
│  ┌────────┴────────┐   ┌───────┴────────┐                      │
│  │   OTP Service   │   │  Token Service │                      │
│  └────────┬────────┘   └───────┬────────┘                      │
│           │                     │                               │
│  ┌────────┴────────┐   ┌───────┴────────┐                      │
│  │  SMS Provider   │   │    Database    │                      │
│  │  (Twilio/Local) │   │  (PostgreSQL)  │                      │
│  └─────────────────┘   └────────────────┘                      │
└─────────────────────────────────────────────────────────────────┘
```

### Components

#### Mobile App Components

| Component | Technology | Responsibility |
|-----------|------------|----------------|
| AuthContext | React Context | Global auth state management |
| SecureStorageService | expo-secure-store | Encrypted token/PIN storage |
| BiometricService | expo-local-authentication | Face ID / Touch ID / Fingerprint |
| AuthService | Axios + interceptors | API calls, token refresh |
| AuthScreens | React Native screens | UI for auth flows |

#### Backend Components

| Component | Technology | Responsibility |
|-----------|------------|----------------|
| Auth API | Node.js + Express/Fastify | REST endpoints |
| OTP Service | Twilio / Local SMS Gateway | SMS delivery |
| Token Service | JWT (RS256) | Token generation, validation |
| User Repository | PostgreSQL + Prisma | User data persistence |
| Rate Limiter | Redis | Prevent brute force |

### Data Models

#### User Model
```typescript
interface User {
  id: string;              // UUID
  phoneNumber: string;     // E.164 format (+2975551234)
  phoneVerified: boolean;
  pinHash: string;         // bcrypt hash
  displayName: string;
  profilePhotoUrl?: string;
  biometricsEnabled: boolean;
  language: 'pap' | 'nl' | 'en' | 'es';
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
}
```

#### OTP Model
```typescript
interface OTP {
  id: string;
  phoneNumber: string;
  code: string;           // 6-digit code (hashed)
  attempts: number;
  expiresAt: Date;
  createdAt: Date;
  verified: boolean;
}
```

#### Session Model
```typescript
interface Session {
  id: string;
  userId: string;
  refreshToken: string;   // hashed
  deviceInfo: string;
  ipAddress: string;
  expiresAt: Date;
  createdAt: Date;
}
```

### API Specifications

#### POST /auth/otp/request
Request OTP for phone verification
```typescript
// Request
{
  phoneNumber: "+2975551234"
}

// Response 200
{
  success: true,
  expiresIn: 300,  // seconds
  retryAfter: 60   // seconds until can request again
}

// Response 429 (Rate Limited)
{
  error: "TOO_MANY_REQUESTS",
  retryAfter: 900  // locked for 15 minutes
}
```

#### POST /auth/otp/verify
Verify OTP and get registration token
```typescript
// Request
{
  phoneNumber: "+2975551234",
  code: "123456"
}

// Response 200 (New User)
{
  isNewUser: true,
  registrationToken: "temp_token_for_registration"
}

// Response 200 (Existing User)
{
  isNewUser: false,
  requiresPin: true
}

// Response 401
{
  error: "INVALID_OTP",
  attemptsRemaining: 3
}
```

#### POST /auth/register
Complete registration with PIN
```typescript
// Request
{
  registrationToken: "temp_token",
  pin: "1234",
  displayName: "Juan",
  language: "pap"
}

// Response 201
{
  user: { id, phoneNumber, displayName },
  accessToken: "jwt_access_token",
  refreshToken: "jwt_refresh_token",
  expiresIn: 900
}
```

#### POST /auth/login
Login with PIN
```typescript
// Request
{
  phoneNumber: "+2975551234",
  pin: "1234"
}

// Response 200
{
  user: { id, phoneNumber, displayName, profilePhotoUrl },
  accessToken: "jwt_access_token",
  refreshToken: "jwt_refresh_token",
  expiresIn: 900
}
```

#### POST /auth/refresh
Refresh access token
```typescript
// Request
{
  refreshToken: "jwt_refresh_token"
}

// Response 200
{
  accessToken: "new_jwt_access_token",
  expiresIn: 900
}
```

#### POST /auth/logout
Logout and invalidate session
```typescript
// Request (with Authorization header)
{
  allDevices: false  // true to logout everywhere
}

// Response 200
{
  success: true
}
```

## Implementation Considerations

### Dependencies

#### Mobile (Expo/React Native)
| Package | Purpose |
|---------|---------|
| expo-secure-store | Encrypted storage for tokens |
| expo-local-authentication | Biometric authentication |
| expo-notifications | Push notification setup |
| react-hook-form | Form management |
| zod | Input validation |
| axios | HTTP client |
| react-native-country-picker-modal | Country code picker |

#### Backend
| Package | Purpose |
|---------|---------|
| fastify | HTTP server |
| @prisma/client | Database ORM |
| bcrypt | Password hashing |
| jsonwebtoken | JWT handling |
| twilio | SMS delivery |
| redis | Rate limiting, sessions |
| zod | Input validation |

### Constraints

1. **SMS Provider:** Must work reliably in Aruba; evaluate Twilio vs local providers
2. **Phone Numbers:** Only Aruban numbers (+297) supported in MVP
3. **Offline:** Authentication requires internet connection
4. **Device Binding:** Refresh tokens bound to device; new device requires re-verification

### Risk Assessment

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| SMS delivery failures | High | Medium | Backup SMS provider, retry logic |
| Brute force attacks | High | Medium | Rate limiting, lockouts, monitoring |
| Token theft | Critical | Low | Secure storage, short expiry, cert pinning |
| Phone number spoofing | High | Low | OTP verification, device fingerprinting |
| Biometric bypass | Medium | Low | Require PIN periodically |

### Testing Strategy

| Test Type | Coverage | Tools |
|-----------|----------|-------|
| Unit Tests | Auth services, validation, utilities | Jest |
| Integration Tests | API endpoints, database operations | Supertest |
| E2E Tests | Full registration/login flows | Detox (mobile), Playwright (API) |
| Security Tests | Penetration testing, vulnerability scan | OWASP ZAP |
| Load Tests | Concurrent authentication capacity | k6 |

## Acceptance Criteria

### Definition of Done

- [ ] All functional requirements implemented and verified
- [ ] Unit test coverage ≥ 80%
- [ ] Integration tests for all API endpoints
- [ ] E2E tests for registration and login flows
- [ ] Security review completed
- [ ] Performance benchmarks met
- [ ] UI reviewed on iOS and Android devices
- [ ] Accessibility tested (VoiceOver, TalkBack)
- [ ] Error messages translated to all supported languages
- [ ] API documentation complete
- [ ] Code reviewed and approved

### Validation Methods

| Scenario | Expected Result |
|----------|-----------------|
| New user registration | Complete in < 2 minutes |
| OTP received | Within 30 seconds |
| PIN login | Access granted in < 10 seconds |
| Biometric login | Access granted in < 3 seconds |
| Invalid PIN (5x) | Temporary lockout |
| App backgrounded 5+ min | Requires re-authentication |
| Token expired | Automatic refresh, seamless UX |
| No internet | Clear error message |

## User Flows

### Registration Flow
```
┌─────────┐    ┌────────────┐    ┌───────────┐    ┌───────────┐    ┌─────────┐
│ Welcome │───▶│ Enter      │───▶│ Verify    │───▶│ Create    │───▶│ Setup   │
│ Screen  │    │ Phone      │    │ OTP       │    │ PIN       │    │ Profile │
└─────────┘    └────────────┘    └───────────┘    └───────────┘    └─────────┘
                                                                         │
                                                                         ▼
                                                                  ┌───────────┐
                                                                  │ Enable    │
                                                                  │ Biometric │
                                                                  └───────────┘
                                                                         │
                                                                         ▼
                                                                  ┌───────────┐
                                                                  │   Home    │
                                                                  │  Screen   │
                                                                  └───────────┘
```

### Login Flow
```
┌─────────────┐     ┌─────────────┐
│   App       │────▶│  Biometric  │────▶ Success ────▶ Home
│   Launch    │     │   Prompt    │
└─────────────┘     └─────────────┘
                          │
                          ▼ Fail/Cancel
                    ┌─────────────┐
                    │  PIN Entry  │────▶ Success ────▶ Home
                    └─────────────┘
                          │
                          ▼ Forgot PIN
                    ┌─────────────┐
                    │  Phone      │────▶ OTP ────▶ New PIN ────▶ Home
                    │  Verify     │
                    └─────────────┘
```

## Documentation Requirements

### User Documentation
- In-app onboarding tutorial
- FAQ section for authentication issues
- Help center article: "How to reset your PIN"

### Developer Documentation
- API endpoint documentation (OpenAPI/Swagger)
- Authentication flow diagrams
- Security implementation guide
- Environment setup instructions

### API Documentation
- OpenAPI 3.0 specification
- Postman collection for testing
- Error code reference

---

*This specification follows the Pagami-Bek project constitution and maintains alignment with all established principles.*
