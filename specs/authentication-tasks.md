# Tasks: User Authentication

**Feature:** User Authentication  
**Plan:** `/specs/authentication-plan.md`  
**Created:** 2025-12-20  
**Branch:** `feature/authentication`

---

## Task Overview

| Phase | Tasks | Est. Hours |
|-------|-------|------------|
| Phase 1: Setup | 16 tasks | 28-32 hrs |
| Phase 2: Backend | 20 tasks | 36-40 hrs |
| Phase 3: Mobile | 22 tasks | 36-40 hrs |
| Phase 4: Polish | 14 tasks | 24-28 hrs |
| **Total** | **72 tasks** | **124-140 hrs** |

---

## Phase 1: Project Setup & Infrastructure

### M1.1: Mobile Project Setup

| ID | Task | Est. | Priority | Dependencies |
|----|------|------|----------|--------------|
| T1.1.1 | Initialize Expo project with TypeScript: `npx create-expo-app pagami-bek-app --template expo-template-blank-typescript` | 0.5h | P0 | - |
| T1.1.2 | Configure ESLint with React Native rules and Prettier | 1h | P0 | T1.1.1 |
| T1.1.3 | Set up Husky pre-commit hooks for linting | 0.5h | P1 | T1.1.2 |
| T1.1.4 | Install core dependencies: expo-router, react-hook-form, zod, axios | 1h | P0 | T1.1.1 |
| T1.1.5 | Install auth dependencies: expo-secure-store, expo-local-authentication | 0.5h | P0 | T1.1.1 |
| T1.1.6 | Create folder structure: `/src/{screens,components,services,hooks,types,utils,i18n}` | 0.5h | P0 | T1.1.1 |
| T1.1.7 | Configure environment variables with expo-constants | 1h | P0 | T1.1.1 |
| T1.1.8 | Set up expo-router navigation structure | 2h | P0 | T1.1.4 |

### M1.2: Backend Project Setup

| ID | Task | Est. | Priority | Dependencies |
|----|------|------|----------|--------------|
| T1.2.1 | Initialize Node.js project with TypeScript: `npm init`, `tsc --init` | 0.5h | P0 | - |
| T1.2.2 | Install Fastify and core plugins (cors, helmet, rate-limit) | 1h | P0 | T1.2.1 |
| T1.2.3 | Configure TypeScript paths and build scripts | 1h | P0 | T1.2.1 |
| T1.2.4 | Set up Prisma ORM with PostgreSQL provider | 1h | P0 | T1.2.1 |
| T1.2.5 | Configure Redis client (ioredis) | 1h | P0 | T1.2.1 |
| T1.2.6 | Create folder structure: `/src/{routes,services,repositories,middlewares,utils,types}` | 0.5h | P0 | T1.2.1 |
| T1.2.7 | Set up Pino logger with request tracing | 1h | P1 | T1.2.2 |
| T1.2.8 | Create global error handler middleware | 1h | P0 | T1.2.2 |
| T1.2.9 | Configure environment variables with dotenv | 0.5h | P0 | T1.2.1 |

### M1.3: Database Schema

| ID | Task | Est. | Priority | Dependencies |
|----|------|------|----------|--------------|
| T1.3.1 | Create Prisma schema with User model | 1h | P0 | T1.2.4 |
| T1.3.2 | Add OTP model to Prisma schema | 0.5h | P0 | T1.3.1 |
| T1.3.3 | Add Session model to Prisma schema | 0.5h | P0 | T1.3.1 |
| T1.3.4 | Add LoginAttempt model to Prisma schema | 0.5h | P1 | T1.3.1 |
| T1.3.5 | Generate and run initial migration | 1h | P0 | T1.3.3 |
| T1.3.6 | Create database seed script for dev data | 1h | P2 | T1.3.5 |

### M1.4: DevOps Setup

| ID | Task | Est. | Priority | Dependencies |
|----|------|------|----------|--------------|
| T1.4.1 | Create Docker Compose for PostgreSQL + Redis | 1h | P0 | - |
| T1.4.2 | Create Dockerfile for backend | 1h | P1 | T1.2.1 |
| T1.4.3 | Configure GitHub Actions for backend linting/testing | 2h | P1 | T1.2.1 |
| T1.4.4 | Configure GitHub Actions for mobile linting | 1h | P1 | T1.1.1 |
| T1.4.5 | Set up Expo EAS build configuration | 1h | P1 | T1.1.1 |
| T1.4.6 | Configure Swagger/OpenAPI documentation | 2h | P1 | T1.2.2 |
| T1.4.7 | Create health check endpoint `/health` | 0.5h | P0 | T1.2.2 |

---

## Phase 2: Core Authentication Backend

### M2.1: OTP Service

| ID | Task | Est. | Priority | Dependencies |
|----|------|------|----------|--------------|
| T2.1.1 | Create OTP generator utility (6-digit cryptographic random) | 1h | P0 | T1.2.1 |
| T2.1.2 | Create Twilio SMS service wrapper | 2h | P0 | T1.2.1 |
| T2.1.3 | Create OTP repository (save, find, verify, delete) | 2h | P0 | T1.3.5 |
| T2.1.4 | Implement OTP rate limiting with Redis | 2h | P0 | T1.2.5 |
| T2.1.5 | Create OTP service (request, verify, cleanup) | 2h | P0 | T2.1.1, T2.1.2, T2.1.3 |
| T2.1.6 | Add OTP expiration check (5 min) | 0.5h | P0 | T2.1.3 |
| T2.1.7 | Implement lockout after 5 failed attempts | 1h | P0 | T2.1.4 |
| T2.1.8 | Write unit tests for OTP service | 2h | P0 | T2.1.5 |

### M2.2: PIN Service

| ID | Task | Est. | Priority | Dependencies |
|----|------|------|----------|--------------|
| T2.2.1 | Create PIN validation rules (reject weak PINs) | 1h | P0 | T1.2.1 |
| T2.2.2 | Implement bcrypt hashing for PIN storage | 1h | P0 | T1.2.1 |
| T2.2.3 | Create PIN service (create, verify, reset) | 2h | P0 | T2.2.1, T2.2.2 |
| T2.2.4 | Implement PIN attempt tracking with Redis | 1h | P0 | T1.2.5 |
| T2.2.5 | Add lockout mechanism (5 attempts = 5 min lock) | 1h | P0 | T2.2.4 |
| T2.2.6 | Implement force re-verify after 10 failed attempts | 1h | P1 | T2.2.4 |
| T2.2.7 | Write unit tests for PIN service | 2h | P0 | T2.2.3 |

### M2.3: Token Service

| ID | Task | Est. | Priority | Dependencies |
|----|------|------|----------|--------------|
| T2.3.1 | Generate RS256 key pair and configure storage | 1h | P0 | T1.2.1 |
| T2.3.2 | Create access token generator (15 min expiry) | 1h | P0 | T2.3.1 |
| T2.3.3 | Create refresh token generator (30 day expiry) | 1h | P0 | T2.3.1 |
| T2.3.4 | Implement token verification utility | 1h | P0 | T2.3.1 |
| T2.3.5 | Create session repository (create, find, revoke) | 2h | P0 | T1.3.5 |
| T2.3.6 | Implement token refresh logic with session validation | 2h | P0 | T2.3.4, T2.3.5 |
| T2.3.7 | Create auth middleware for protected routes | 2h | P0 | T2.3.4 |
| T2.3.8 | Write unit tests for token service | 2h | P0 | T2.3.6 |

### M2.4: Auth API Endpoints

| ID | Task | Est. | Priority | Dependencies |
|----|------|------|----------|--------------|
| T2.4.1 | Create Zod schemas for all auth requests/responses | 1h | P0 | T1.2.1 |
| T2.4.2 | Implement `POST /auth/otp/request` endpoint | 1.5h | P0 | T2.1.5, T2.4.1 |
| T2.4.3 | Implement `POST /auth/otp/verify` endpoint | 1.5h | P0 | T2.1.5, T2.4.1 |
| T2.4.4 | Implement `POST /auth/register` endpoint | 2h | P0 | T2.2.3, T2.3.2, T2.4.1 |
| T2.4.5 | Implement `POST /auth/login` endpoint | 2h | P0 | T2.2.3, T2.3.2, T2.4.1 |
| T2.4.6 | Implement `POST /auth/refresh` endpoint | 1.5h | P0 | T2.3.6, T2.4.1 |
| T2.4.7 | Implement `POST /auth/logout` endpoint | 1h | P0 | T2.3.5, T2.4.1 |
| T2.4.8 | Implement `POST /auth/logout-all` endpoint | 1h | P1 | T2.3.5, T2.4.1 |
| T2.4.9 | Create standardized error response format | 1h | P0 | T1.2.8 |
| T2.4.10 | Write integration tests for all endpoints | 4h | P0 | T2.4.7 |

---

## Phase 3: Mobile Authentication Screens

### M3.1: Auth Service & Storage

| ID | Task | Est. | Priority | Dependencies |
|----|------|------|----------|--------------|
| T3.1.1 | Create SecureStorageService wrapper for expo-secure-store | 2h | P0 | T1.1.5 |
| T3.1.2 | Create AuthContext with React Context API | 2h | P0 | T1.1.1 |
| T3.1.3 | Implement auth state persistence (load tokens on startup) | 1h | P0 | T3.1.1, T3.1.2 |
| T3.1.4 | Create APIClient with axios and base configuration | 1h | P0 | T1.1.4 |
| T3.1.5 | Implement axios interceptor for auth header injection | 1h | P0 | T3.1.4, T3.1.2 |
| T3.1.6 | Implement automatic token refresh in interceptor | 2h | P0 | T3.1.5 |
| T3.1.7 | Create useAuth hook for components | 1h | P0 | T3.1.2 |
| T3.1.8 | Write unit tests for auth services | 2h | P0 | T3.1.6 |

### M3.2: Registration Flow Screens

| ID | Task | Est. | Priority | Dependencies |
|----|------|------|----------|--------------|
| T3.2.1 | Create Welcome/Splash screen with logo and "Get Started" button | 2h | P0 | T1.1.8 |
| T3.2.2 | Create PhoneInputScreen with country code picker (+297 default) | 3h | P0 | T1.1.4 |
| T3.2.3 | Implement phone number validation (Aruba format) | 1h | P0 | T3.2.2 |
| T3.2.4 | Create OTPVerifyScreen with 6-digit input fields | 3h | P0 | T1.1.8 |
| T3.2.5 | Implement auto-advance on digit entry | 1h | P1 | T3.2.4 |
| T3.2.6 | Add resend OTP button with 60-second countdown | 1h | P0 | T3.2.4 |
| T3.2.7 | Create PINCreateScreen with 4-digit input | 2h | P0 | T1.1.8 |
| T3.2.8 | Create PINConfirmScreen for PIN confirmation | 1h | P0 | T3.2.7 |
| T3.2.9 | Add weak PIN rejection UI with feedback | 1h | P0 | T3.2.7 |
| T3.2.10 | Create ProfileSetupScreen (name, optional photo) | 2h | P0 | T1.1.8 |
| T3.2.11 | Implement language selection (Papiamento, Dutch, English, Spanish) | 1h | P1 | T3.2.10 |
| T3.2.12 | Wire up registration flow with API calls | 2h | P0 | T3.2.10, T3.1.4 |

### M3.3: Login Flow Screens

| ID | Task | Est. | Priority | Dependencies |
|----|------|------|----------|--------------|
| T3.3.1 | Create LoginScreen with PIN input | 2h | P0 | T1.1.8 |
| T3.3.2 | Display user avatar and name on login screen | 1h | P1 | T3.3.1, T3.1.3 |
| T3.3.3 | Implement PIN verification with API | 1h | P0 | T3.3.1, T3.1.4 |
| T3.3.4 | Add "Forgot PIN" link and flow | 2h | P0 | T3.3.1 |
| T3.3.5 | Create session expired handling (redirect to login) | 1h | P0 | T3.1.6 |

### M3.4: Biometric Service

| ID | Task | Est. | Priority | Dependencies |
|----|------|------|----------|--------------|
| T3.4.1 | Create BiometricService wrapper for expo-local-authentication | 2h | P0 | T1.1.5 |
| T3.4.2 | Check device biometric capability on app start | 1h | P0 | T3.4.1 |
| T3.4.3 | Create biometric enrollment prompt after PIN setup | 1h | P0 | T3.4.1 |
| T3.4.4 | Implement biometric authentication on login | 2h | P0 | T3.4.1, T3.3.1 |
| T3.4.5 | Add PIN fallback after 3 biometric failures | 1h | P0 | T3.4.4 |
| T3.4.6 | Implement app background timeout (5 min) requiring re-auth | 1h | P0 | T3.4.4 |

### M3.5: Profile & Settings

| ID | Task | Est. | Priority | Dependencies |
|----|------|------|----------|--------------|
| T3.5.1 | Create ProfileScreen showing user info | 2h | P1 | T1.1.8, T3.1.2 |
| T3.5.2 | Implement edit profile functionality (name, photo) | 2h | P1 | T3.5.1 |
| T3.5.3 | Create SecuritySettingsScreen | 1h | P1 | T1.1.8 |
| T3.5.4 | Add change PIN flow | 2h | P1 | T3.5.3 |
| T3.5.5 | Add biometrics toggle in settings | 1h | P1 | T3.5.3, T3.4.1 |
| T3.5.6 | Implement logout button with confirmation | 1h | P0 | T3.5.1, T3.1.2 |
| T3.5.7 | Implement "Logout all devices" option | 1h | P1 | T3.5.3 |

---

## Phase 4: Integration & Polish

### M4.1: E2E Testing

| ID | Task | Est. | Priority | Dependencies |
|----|------|------|----------|--------------|
| T4.1.1 | Set up Detox for React Native E2E testing | 2h | P0 | Phase 3 |
| T4.1.2 | Write E2E test: New user registration flow | 2h | P0 | T4.1.1 |
| T4.1.3 | Write E2E test: Login with PIN | 1h | P0 | T4.1.1 |
| T4.1.4 | Write E2E test: Login with biometrics (mocked) | 1h | P1 | T4.1.1 |
| T4.1.5 | Write E2E test: Forgot PIN recovery | 1h | P1 | T4.1.1 |
| T4.1.6 | Write E2E test: Token refresh flow | 1h | P0 | T4.1.1 |
| T4.1.7 | Set up backend API integration tests with Supertest | 2h | P0 | Phase 2 |

### M4.2: Security Hardening

| ID | Task | Est. | Priority | Dependencies |
|----|------|------|----------|--------------|
| T4.2.1 | Implement certificate pinning with react-native-ssl-pinning | 2h | P0 | T3.1.4 |
| T4.2.2 | Add request signing for sensitive endpoints | 2h | P1 | T3.1.4 |
| T4.2.3 | Review and complete OWASP Mobile Top 10 checklist | 2h | P0 | Phase 3 |
| T4.2.4 | Conduct basic security penetration testing | 2h | P1 | Phase 3 |

### M4.3: Localization

| ID | Task | Est. | Priority | Dependencies |
|----|------|------|----------|--------------|
| T4.3.1 | Set up i18next with react-i18next | 1h | P0 | T1.1.1 |
| T4.3.2 | Extract all strings to translation files | 2h | P0 | Phase 3, T4.3.1 |
| T4.3.3 | Translate strings to Papiamento | 1h | P0 | T4.3.2 |
| T4.3.4 | Translate strings to Dutch | 0.5h | P1 | T4.3.2 |
| T4.3.5 | Translate strings to Spanish | 0.5h | P1 | T4.3.2 |
| T4.3.6 | Implement language switching in settings | 1h | P0 | T4.3.1, T3.5.3 |

### M4.4: Performance & Polish

| ID | Task | Est. | Priority | Dependencies |
|----|------|------|----------|--------------|
| T4.4.1 | Optimize app startup time (target < 2s) | 2h | P1 | Phase 3 |
| T4.4.2 | Add loading states and skeleton screens | 2h | P1 | Phase 3 |
| T4.4.3 | Implement haptic feedback on PIN entry | 0.5h | P2 | T3.2.7 |
| T4.4.4 | Accessibility audit: VoiceOver (iOS) | 1h | P1 | Phase 3 |
| T4.4.5 | Accessibility audit: TalkBack (Android) | 1h | P1 | Phase 3 |
| T4.4.6 | Create app icon and splash screen assets | 2h | P0 | - |
| T4.4.7 | Set up Sentry for error tracking | 1h | P1 | T1.1.1, T1.2.1 |

---

## Task Dependencies Graph

```
Phase 1 (Setup)
├── T1.1.x (Mobile) ──────────────────────┐
├── T1.2.x (Backend) ─────────────────────┼──▶ Phase 2
├── T1.3.x (Database) ────────────────────┤
└── T1.4.x (DevOps) ──────────────────────┘

Phase 2 (Backend)
├── T2.1.x (OTP) ─────────────────────────┐
├── T2.2.x (PIN) ─────────────────────────┼──▶ Phase 3
├── T2.3.x (Token) ───────────────────────┤
└── T2.4.x (API) ─────────────────────────┘

Phase 3 (Mobile)
├── T3.1.x (Auth Service) ────────────────┐
├── T3.2.x (Registration) ────────────────┤
├── T3.3.x (Login) ───────────────────────┼──▶ Phase 4
├── T3.4.x (Biometric) ───────────────────┤
└── T3.5.x (Profile) ─────────────────────┘

Phase 4 (Polish)
├── T4.1.x (Testing) ─────────────────────┐
├── T4.2.x (Security) ────────────────────┼──▶ Release
├── T4.3.x (Localization) ────────────────┤
└── T4.4.x (Polish) ──────────────────────┘
```

---

## Quick Start Commands

### Phase 1 Setup
```bash
# Mobile
npx create-expo-app pagami-bek-app --template expo-template-blank-typescript
cd pagami-bek-app
npx expo install expo-router expo-secure-store expo-local-authentication

# Backend
mkdir pagami-bek-api && cd pagami-bek-api
npm init -y
npm install fastify @fastify/cors @fastify/helmet @prisma/client ioredis
npm install -D typescript @types/node prisma ts-node-dev

# Database
docker-compose up -d postgres redis
npx prisma migrate dev --name init
```

---

## Definition of Done Checklist

For each task:
- [ ] Code implemented and working
- [ ] Unit tests written and passing
- [ ] Code reviewed (or self-reviewed for solo dev)
- [ ] No linting errors
- [ ] Documented if API/public function
- [ ] Tested on iOS simulator
- [ ] Tested on Android emulator

---

*Tasks generated from Pagami-Bek authentication implementation plan*
