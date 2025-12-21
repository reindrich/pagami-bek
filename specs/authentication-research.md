# Research: Authentication for Mobile Payment Apps

**Feature:** User Authentication  
**Date:** 2025-12-20

---

## 1. Competitive Analysis

### Tikkie (Netherlands)
- **Auth Method:** Bank account linking via iDEAL
- **Security:** Relies on bank's security (2FA via bank app)
- **Pros:** No separate PIN needed, trusted
- **Cons:** Requires Dutch bank account, not applicable to Aruba

### Venmo (USA)
- **Auth Method:** Phone + email + PIN/biometric
- **Security:** Optional PIN, device trust
- **Pros:** Fast onboarding
- **Cons:** Lower security baseline

### Cash App (USA)
- **Auth Method:** Phone + PIN + Face ID
- **Security:** Required PIN for all transactions
- **Pros:** Good balance of security/usability
- **Cons:** PIN fatigue

### Recommendation for Pagami-Bek
Adopt Cash App model: Phone verification + mandatory PIN + optional biometrics. This provides strong security without bank dependencies (important for Aruba market).

---

## 2. Technical Research

### OTP Delivery in Aruba

#### SMS Providers Evaluated
| Provider | Coverage in Aruba | Cost/SMS | Reliability |
|----------|-------------------|----------|-------------|
| Twilio | Yes (+297) | $0.0075 | 99%+ |
| MessageBird | Yes | $0.008 | 99%+ |
| SETAR (local) | Native | TBD | Highest |
| Digicel (local) | Native | TBD | High |

**Recommendation:** Start with Twilio for development, evaluate SETAR/Digicel partnership for production (better delivery rates, lower latency).

### Secure Storage

#### iOS - Keychain Services
- Hardware-backed encryption
- Biometric protection available
- Shared across app reinstalls (if iCloud Keychain enabled)
- **expo-secure-store** uses this automatically

#### Android - Keystore System
- Hardware-backed since Android 6.0
- Encrypted storage tied to device
- Lost on factory reset
- **expo-secure-store** uses this automatically

### Biometric Authentication Standards

#### iOS Requirements
- Face ID requires `NSFaceIDUsageDescription` in Info.plist
- Touch ID works on iPhone 5S through iPhone 8
- Face ID on iPhone X and later

#### Android Requirements
- BiometricPrompt API (Android 9+)
- Falls back to fingerprint on older devices
- Must declare `USE_BIOMETRIC` permission

### Token Best Practices

#### JWT Structure (RS256)
```
Header: { alg: "RS256", typ: "JWT" }
Payload: {
  sub: "user_id",
  iat: issued_at,
  exp: expiration,
  jti: unique_token_id,
  device: "device_fingerprint"
}
```

#### Token Lifetimes (Industry Standard)
| Token Type | Tikkie | Venmo | Our Choice |
|------------|--------|-------|------------|
| Access | 5 min | 60 min | 15 min |
| Refresh | 7 days | 90 days | 30 days |

---

## 3. Security Considerations

### OWASP Mobile Top 10 Relevance

| Risk | Relevance | Mitigation |
|------|-----------|------------|
| M1: Improper Platform Usage | High | Use native secure storage APIs |
| M2: Insecure Data Storage | Critical | Keychain/Keystore only |
| M3: Insecure Communication | Critical | TLS 1.3 + cert pinning |
| M4: Insecure Authentication | Critical | OTP + PIN + biometric |
| M5: Insufficient Cryptography | High | bcrypt for PIN, RS256 for JWT |
| M8: Code Tampering | Medium | App integrity checks (future) |
| M9: Reverse Engineering | Medium | Code obfuscation (future) |

### Rate Limiting Strategy
```
OTP Request: 3/minute, 10/hour, 20/day per phone
OTP Verify: 5 attempts, then 15-min lockout
PIN Attempt: 5 attempts, then 5-min lockout, 10 = re-verify phone
Login: 10/minute per IP
```

### Certificate Pinning
Pin against leaf certificate + backup intermediate. Use `react-native-ssl-pinning` or Expo config plugins.

---

## 4. Aruba-Specific Considerations

### Phone Number Format
- Country code: +297
- Local numbers: 7 digits
- Format: +297 XXX XXXX
- No area codes

### Language Requirements
| Language | % Speakers | Priority |
|----------|------------|----------|
| Papiamento | 70% | Primary |
| Dutch | 15% | Secondary |
| Spanish | 10% | Secondary |
| English | 5% | Secondary |

### Banking Landscape
- **Major banks:** Aruba Bank, RBC, CMB
- **Challenge:** No unified payment API like iDEAL
- **Approach:** Start with request-only (no direct payments), add bank linking later

### Cultural Notes
- Cash still common; digital payments growing
- WhatsApp dominant messaging platform
- Sharing payment links via WhatsApp critical

---

## 5. Technology Decisions

### Confirmed Stack

| Layer | Technology | Rationale |
|-------|------------|-----------|
| Mobile | Expo + React Native | Flexibility, OTA updates |
| Language | TypeScript | Type safety, better DX |
| Backend | Fastify | Fast, TypeScript native |
| Database | PostgreSQL | Reliable, full-featured |
| Cache | Redis | Rate limiting, sessions |
| ORM | Prisma | Type-safe, migrations |
| SMS | Twilio → Local | Coverage, future optimization |

### Package Selection

#### Mobile
| Package | Version | Purpose |
|---------|---------|---------|
| expo | ~50.0.0 | Framework |
| expo-secure-store | ~12.0.0 | Secure storage |
| expo-local-authentication | ~13.0.0 | Biometrics |
| expo-router | ~3.0.0 | Navigation |
| react-hook-form | ^7.49.0 | Forms |
| zod | ^3.22.0 | Validation |
| axios | ^1.6.0 | HTTP client |
| i18next | ^23.0.0 | Localization |

#### Backend
| Package | Version | Purpose |
|---------|---------|---------|
| fastify | ^4.25.0 | HTTP server |
| @prisma/client | ^5.7.0 | Database ORM |
| bcrypt | ^5.1.0 | PIN hashing |
| jsonwebtoken | ^9.0.0 | JWT handling |
| twilio | ^4.20.0 | SMS |
| ioredis | ^5.3.0 | Redis client |
| zod | ^3.22.0 | Validation |

---

## 6. Open Questions

| Question | Status | Resolution |
|----------|--------|------------|
| Local SMS provider pricing? | Open | Contact SETAR/Digicel |
| Bank API availability? | Open | Research in Phase 2 |
| Data residency requirements? | Open | Check Aruba regulations |
| App name trademark? | Open | Legal check needed |

---

## 7. References

- [OWASP Mobile Security](https://owasp.org/www-project-mobile-security/)
- [Apple Human Interface Guidelines - Authentication](https://developer.apple.com/design/human-interface-guidelines/authentication)
- [Material Design - Login](https://m3.material.io/foundations/interaction/login)
- [JWT Best Practices](https://datatracker.ietf.org/doc/html/rfc8725)
- [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/)
- [Expo LocalAuthentication](https://docs.expo.dev/versions/latest/sdk/local-authentication/)

---

*Research compiled for Pagami-Bek authentication feature*
