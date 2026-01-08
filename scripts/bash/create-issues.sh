#!/bin/bash

# Create GitHub Issues for Pagami-Bek Authentication Feature
# Run from project root: ./scripts/bash/create-issues.sh

set -e
unset GITHUB_TOKEN

echo "Creating GitHub Issues for Authentication Feature..."

# Phase 1: Setup - Mobile Project
gh issue create --title "T1.1.1: Initialize Expo project with TypeScript" --label "phase-1-setup,priority-p0" --body "## Task
Initialize Expo project with TypeScript template.

## Command
\`\`\`bash
npx create-expo-app pagami-bek-app --template expo-template-blank-typescript
\`\`\`

## Acceptance Criteria
- [ ] Expo project created successfully
- [ ] TypeScript configured
- [ ] App runs in simulator

**Estimate:** 0.5h"

gh issue create --title "T1.1.2: Configure ESLint and Prettier for mobile" --label "phase-1-setup,priority-p0" --body "## Task
Configure ESLint with React Native rules and Prettier.

## Acceptance Criteria
- [ ] ESLint installed and configured
- [ ] Prettier installed and configured
- [ ] Scripts added to package.json
- [ ] No linting errors on initial codebase

**Estimate:** 1h
**Depends on:** #1"

gh issue create --title "T1.1.3: Set up Husky pre-commit hooks" --label "phase-1-setup,priority-p1" --body "## Task
Set up Husky pre-commit hooks for linting.

## Acceptance Criteria
- [ ] Husky installed
- [ ] Pre-commit hook runs lint
- [ ] Commits blocked if lint fails

**Estimate:** 0.5h
**Depends on:** #2"

gh issue create --title "T1.1.4: Install core mobile dependencies" --label "phase-1-setup,priority-p0" --body "## Task
Install core dependencies: expo-router, react-hook-form, zod, axios.

## Command
\`\`\`bash
npx expo install expo-router react-hook-form zod axios
\`\`\`

## Acceptance Criteria
- [ ] All packages installed
- [ ] No dependency conflicts

**Estimate:** 1h
**Depends on:** #1"

gh issue create --title "T1.1.5: Install auth dependencies (secure-store, local-auth)" --label "phase-1-setup,priority-p0" --body "## Task
Install auth dependencies: expo-secure-store, expo-local-authentication.

## Command
\`\`\`bash
npx expo install expo-secure-store expo-local-authentication
\`\`\`

## Acceptance Criteria
- [ ] Packages installed
- [ ] Can import in code

**Estimate:** 0.5h
**Depends on:** #1"

gh issue create --title "T1.1.6: Create mobile folder structure" --label "phase-1-setup,priority-p0" --body "## Task
Create folder structure: \`/src/{screens,components,services,hooks,types,utils,i18n}\`

## Acceptance Criteria
- [ ] All folders created
- [ ] Index files where appropriate
- [ ] README in each major folder

**Estimate:** 0.5h
**Depends on:** #1"

gh issue create --title "T1.1.7: Configure environment variables" --label "phase-1-setup,priority-p0" --body "## Task
Configure environment variables with expo-constants.

## Acceptance Criteria
- [ ] .env file created with API_URL
- [ ] Environment variables accessible in code
- [ ] .env.example committed

**Estimate:** 1h
**Depends on:** #1"

gh issue create --title "T1.1.8: Set up expo-router navigation structure" --label "phase-1-setup,priority-p0" --body "## Task
Set up expo-router navigation structure for auth flows.

## Routes
- \`/\` - Welcome/Splash
- \`/(auth)/phone\` - Phone input
- \`/(auth)/otp\` - OTP verification
- \`/(auth)/pin-setup\` - PIN creation
- \`/(auth)/profile-setup\` - Profile setup
- \`/(app)/\` - Main app (protected)

## Acceptance Criteria
- [ ] Navigation structure defined
- [ ] Auth guard for protected routes
- [ ] Smooth transitions

**Estimate:** 2h
**Depends on:** #4"

# Phase 1: Setup - Backend
gh issue create --title "T1.2.1: Initialize Node.js backend with TypeScript" --label "phase-1-setup,priority-p0" --body "## Task
Initialize Node.js project with TypeScript.

## Commands
\`\`\`bash
mkdir pagami-bek-api && cd pagami-bek-api
npm init -y
npm install typescript @types/node ts-node-dev
npx tsc --init
\`\`\`

## Acceptance Criteria
- [ ] Project initialized
- [ ] TypeScript configured
- [ ] Build script works

**Estimate:** 0.5h"

gh issue create --title "T1.2.2: Install Fastify and core plugins" --label "phase-1-setup,priority-p0" --body "## Task
Install Fastify and core plugins (cors, helmet, rate-limit).

## Command
\`\`\`bash
npm install fastify @fastify/cors @fastify/helmet @fastify/rate-limit
\`\`\`

## Acceptance Criteria
- [ ] Fastify server starts
- [ ] CORS configured
- [ ] Helmet security headers
- [ ] Rate limiting working

**Estimate:** 1h
**Depends on:** #9"

gh issue create --title "T1.2.3: Configure TypeScript paths and build scripts" --label "phase-1-setup,priority-p0" --body "## Task
Configure TypeScript paths and build scripts.

## Acceptance Criteria
- [ ] Path aliases configured (@/services, @/utils, etc.)
- [ ] Build script produces JS output
- [ ] Dev script with hot reload

**Estimate:** 1h
**Depends on:** #9"

gh issue create --title "T1.2.4: Set up Prisma ORM with PostgreSQL" --label "phase-1-setup,priority-p0" --body "## Task
Set up Prisma ORM with PostgreSQL provider.

## Commands
\`\`\`bash
npm install @prisma/client
npm install -D prisma
npx prisma init
\`\`\`

## Acceptance Criteria
- [ ] Prisma initialized
- [ ] Database URL configured
- [ ] Prisma client generated

**Estimate:** 1h
**Depends on:** #9"

gh issue create --title "T1.2.5: Configure Redis client (ioredis)" --label "phase-1-setup,priority-p0" --body "## Task
Configure Redis client using ioredis.

## Command
\`\`\`bash
npm install ioredis @types/ioredis
\`\`\`

## Acceptance Criteria
- [ ] Redis client configured
- [ ] Connection tested
- [ ] Graceful disconnect on shutdown

**Estimate:** 1h
**Depends on:** #9"

gh issue create --title "T1.2.6: Create backend folder structure" --label "phase-1-setup,priority-p0" --body "## Task
Create folder structure: \`/src/{routes,services,repositories,middlewares,utils,types}\`

## Acceptance Criteria
- [ ] All folders created
- [ ] Index files for exports
- [ ] Clear separation of concerns

**Estimate:** 0.5h
**Depends on:** #9"

gh issue create --title "T1.2.7: Set up Pino logger with request tracing" --label "phase-1-setup,priority-p1" --body "## Task
Set up Pino logger with request tracing.

## Acceptance Criteria
- [ ] Pino configured with Fastify
- [ ] Request ID in all logs
- [ ] Pretty print in development

**Estimate:** 1h
**Depends on:** #10"

gh issue create --title "T1.2.8: Create global error handler middleware" --label "phase-1-setup,priority-p0" --body "## Task
Create global error handler middleware.

## Acceptance Criteria
- [ ] Catches all unhandled errors
- [ ] Returns standardized error response
- [ ] Logs errors with stack trace
- [ ] Hides internal errors in production

**Estimate:** 1h
**Depends on:** #10"

gh issue create --title "T1.2.9: Configure backend environment variables" --label "phase-1-setup,priority-p0" --body "## Task
Configure environment variables with dotenv.

## Variables
- DATABASE_URL
- REDIS_URL
- JWT_SECRET
- TWILIO_SID, TWILIO_TOKEN
- NODE_ENV

## Acceptance Criteria
- [ ] .env file created
- [ ] .env.example committed
- [ ] Variables accessible in code

**Estimate:** 0.5h
**Depends on:** #9"

# Phase 1: Database
gh issue create --title "T1.3.1: Create Prisma schema with User model" --label "phase-1-setup,priority-p0" --body "## Task
Create Prisma schema with User model.

## Model Fields
- id (UUID)
- phoneNumber (unique)
- phoneVerified
- pinHash
- displayName
- profilePhotoUrl
- biometricsEnabled
- language
- timestamps

## Acceptance Criteria
- [ ] User model defined
- [ ] Correct field types
- [ ] Indexes on phoneNumber

**Estimate:** 1h
**Depends on:** #12"

gh issue create --title "T1.3.2: Add OTP model to Prisma schema" --label "phase-1-setup,priority-p0" --body "## Task
Add OTP model to Prisma schema.

## Model Fields
- id, phoneNumber, codeHash
- attempts, expiresAt, verified
- createdAt

## Acceptance Criteria
- [ ] OTP model defined
- [ ] Index on phoneNumber + expiresAt

**Estimate:** 0.5h
**Depends on:** #18"

gh issue create --title "T1.3.3: Add Session model to Prisma schema" --label "phase-1-setup,priority-p0" --body "## Task
Add Session model to Prisma schema.

## Model Fields
- id, userId (FK), refreshTokenHash
- deviceInfo, ipAddress
- expiresAt, createdAt

## Acceptance Criteria
- [ ] Session model defined
- [ ] Foreign key to User
- [ ] Cascade delete

**Estimate:** 0.5h
**Depends on:** #18"

gh issue create --title "T1.3.4: Add LoginAttempt model to Prisma schema" --label "phase-1-setup,priority-p1" --body "## Task
Add LoginAttempt model for security audit.

## Acceptance Criteria
- [ ] Model defined
- [ ] Indexes for querying

**Estimate:** 0.5h
**Depends on:** #18"

gh issue create --title "T1.3.5: Generate and run initial migration" --label "phase-1-setup,priority-p0" --body "## Task
Generate and run initial database migration.

## Command
\`\`\`bash
npx prisma migrate dev --name init
\`\`\`

## Acceptance Criteria
- [ ] Migration created
- [ ] Migration runs successfully
- [ ] Tables created in database

**Estimate:** 1h
**Depends on:** #20"

gh issue create --title "T1.3.6: Create database seed script" --label "phase-1-setup,priority-p2" --body "## Task
Create database seed script for development data.

## Acceptance Criteria
- [ ] Seed script creates test users
- [ ] Script is idempotent

**Estimate:** 1h
**Depends on:** #22"

# Phase 1: DevOps
gh issue create --title "T1.4.1: Create Docker Compose for PostgreSQL + Redis" --label "phase-1-setup,priority-p0" --body "## Task
Create Docker Compose for local development.

## Services
- PostgreSQL 15
- Redis 7

## Acceptance Criteria
- [ ] docker-compose.yml created
- [ ] \`docker-compose up\` works
- [ ] Data persisted in volumes

**Estimate:** 1h"

gh issue create --title "T1.4.2: Create Dockerfile for backend" --label "phase-1-setup,priority-p1" --body "## Task
Create production Dockerfile for backend.

## Acceptance Criteria
- [ ] Multi-stage build
- [ ] Small final image
- [ ] Non-root user

**Estimate:** 1h
**Depends on:** #9"

gh issue create --title "T1.4.3: Configure GitHub Actions for backend CI" --label "phase-1-setup,priority-p1" --body "## Task
Configure GitHub Actions for backend linting and testing.

## Workflow
- Lint on PR
- Run tests on PR
- Type check

## Acceptance Criteria
- [ ] Workflow file created
- [ ] Runs on PR to main
- [ ] Status checks pass

**Estimate:** 2h
**Depends on:** #9"

gh issue create --title "T1.4.4: Configure GitHub Actions for mobile CI" --label "phase-1-setup,priority-p1" --body "## Task
Configure GitHub Actions for mobile linting.

## Acceptance Criteria
- [ ] Workflow runs ESLint
- [ ] TypeScript check

**Estimate:** 1h
**Depends on:** #1"

gh issue create --title "T1.4.5: Set up Expo EAS build configuration" --label "phase-1-setup,priority-p1" --body "## Task
Set up Expo EAS for iOS and Android builds.

## Acceptance Criteria
- [ ] eas.json configured
- [ ] Development build profile
- [ ] Preview build profile

**Estimate:** 1h
**Depends on:** #1"

gh issue create --title "T1.4.6: Configure Swagger/OpenAPI documentation" --label "phase-1-setup,priority-p1" --body "## Task
Configure Swagger/OpenAPI for API documentation.

## Acceptance Criteria
- [ ] @fastify/swagger installed
- [ ] /docs endpoint serves Swagger UI
- [ ] Schemas documented

**Estimate:** 2h
**Depends on:** #10"

gh issue create --title "T1.4.7: Create health check endpoint" --label "phase-1-setup,priority-p0" --body "## Task
Create GET /health endpoint.

## Response
\`\`\`json
{
  \"status\": \"ok\",
  \"database\": \"connected\",
  \"redis\": \"connected\"
}
\`\`\`

## Acceptance Criteria
- [ ] Endpoint returns 200 when healthy
- [ ] Returns 503 if services down

**Estimate:** 0.5h
**Depends on:** #10"

echo "Phase 1 issues created!"

# Phase 2: OTP Service
gh issue create --title "T2.1.1: Create OTP generator utility" --label "phase-2-backend,priority-p0" --body "## Task
Create cryptographically secure 6-digit OTP generator.

## Acceptance Criteria
- [ ] Uses crypto.randomInt
- [ ] Always 6 digits (zero-padded)
- [ ] Unit tests

**Estimate:** 1h"

gh issue create --title "T2.1.2: Create Twilio SMS service wrapper" --label "phase-2-backend,priority-p0" --body "## Task
Create Twilio SMS service for OTP delivery.

## Acceptance Criteria
- [ ] Twilio SDK configured
- [ ] Send SMS function
- [ ] Error handling
- [ ] Logs delivery status

**Estimate:** 2h"

gh issue create --title "T2.1.3: Create OTP repository" --label "phase-2-backend,priority-p0" --body "## Task
Create OTP repository with CRUD operations.

## Methods
- create(phoneNumber, codeHash)
- findLatest(phoneNumber)
- incrementAttempts(id)
- markVerified(id)
- deleteExpired()

## Acceptance Criteria
- [ ] All methods implemented
- [ ] Uses Prisma client
- [ ] Unit tests

**Estimate:** 2h
**Depends on:** #22"

gh issue create --title "T2.1.4: Implement OTP rate limiting with Redis" --label "phase-2-backend,priority-p0" --body "## Task
Implement rate limiting for OTP requests.

## Limits
- 3 requests/minute
- 10 requests/hour
- 20 requests/day

## Acceptance Criteria
- [ ] Redis counters with TTL
- [ ] Returns retryAfter
- [ ] Lockout after excessive requests

**Estimate:** 2h
**Depends on:** #13"

gh issue create --title "T2.1.5: Create OTP service" --label "phase-2-backend,priority-p0" --body "## Task
Create OTP service combining generator, SMS, and repository.

## Methods
- requestOTP(phoneNumber)
- verifyOTP(phoneNumber, code)

## Acceptance Criteria
- [ ] Generates, stores, sends OTP
- [ ] Verifies with attempt tracking
- [ ] Returns appropriate errors

**Estimate:** 2h
**Depends on:** #32, #33, #34, #35"

gh issue create --title "T2.1.6: Add OTP expiration check (5 min)" --label "phase-2-backend,priority-p0" --body "## Task
Ensure OTPs expire after 5 minutes.

## Acceptance Criteria
- [ ] expiresAt set to now + 5 min
- [ ] Verification rejects expired
- [ ] Cleanup job for old OTPs

**Estimate:** 0.5h
**Depends on:** #34"

gh issue create --title "T2.1.7: Implement OTP lockout after 5 failed attempts" --label "phase-2-backend,priority-p0" --body "## Task
Lock phone number after 5 failed OTP attempts.

## Acceptance Criteria
- [ ] 15-minute lockout
- [ ] Clear lockout on success
- [ ] Return lockout remaining time

**Estimate:** 1h
**Depends on:** #35"

gh issue create --title "T2.1.8: Write unit tests for OTP service" --label "phase-2-backend,priority-p0" --body "## Task
Write comprehensive unit tests for OTP service.

## Test Cases
- Successful OTP request
- Rate limiting
- Successful verification
- Failed verification
- Expiration
- Lockout

## Acceptance Criteria
- [ ] >80% coverage
- [ ] All edge cases tested

**Estimate:** 2h
**Depends on:** #36"

# Phase 2: PIN Service
gh issue create --title "T2.2.1: Create PIN validation rules" --label "phase-2-backend,priority-p0" --body "## Task
Create PIN validation to reject weak PINs.

## Rejected PINs
- Sequential (1234, 4321)
- Repeated (1111, 0000)
- Common (1234, 0000)

## Acceptance Criteria
- [ ] Validation function
- [ ] Returns specific rejection reason
- [ ] Unit tests

**Estimate:** 1h"

gh issue create --title "T2.2.2: Implement bcrypt hashing for PIN" --label "phase-2-backend,priority-p0" --body "## Task
Implement bcrypt hashing for secure PIN storage.

## Acceptance Criteria
- [ ] Hash with salt rounds = 10
- [ ] Verify function
- [ ] Never stores plain PIN

**Estimate:** 1h"

gh issue create --title "T2.2.3: Create PIN service" --label "phase-2-backend,priority-p0" --body "## Task
Create PIN service with create, verify, reset.

## Methods
- createPIN(userId, pin)
- verifyPIN(userId, pin)
- resetPIN(userId, newPin)

## Acceptance Criteria
- [ ] Validates before creating
- [ ] Tracks attempts
- [ ] Handles lockout

**Estimate:** 2h
**Depends on:** #40, #41"

gh issue create --title "T2.2.4: Implement PIN attempt tracking with Redis" --label "phase-2-backend,priority-p0" --body "## Task
Track PIN attempts in Redis.

## Acceptance Criteria
- [ ] Counter per user
- [ ] TTL of 5 minutes
- [ ] Reset on success

**Estimate:** 1h
**Depends on:** #13"

gh issue create --title "T2.2.5: Add PIN lockout mechanism" --label "phase-2-backend,priority-p0" --body "## Task
Lock account after 5 failed PIN attempts.

## Acceptance Criteria
- [ ] 5-minute lockout
- [ ] Returns remaining time
- [ ] Clear on successful login

**Estimate:** 1h
**Depends on:** #43"

gh issue create --title "T2.2.6: Implement force re-verify after 10 failed attempts" --label "phase-2-backend,priority-p1" --body "## Task
Force phone re-verification after 10 cumulative failed attempts.

## Acceptance Criteria
- [ ] Counter persists beyond lockout
- [ ] Clears only on phone verify
- [ ] User notified via SMS

**Estimate:** 1h
**Depends on:** #44"

gh issue create --title "T2.2.7: Write unit tests for PIN service" --label "phase-2-backend,priority-p0" --body "## Task
Write unit tests for PIN service.

## Acceptance Criteria
- [ ] >80% coverage
- [ ] All validation rules tested
- [ ] Lockout tested

**Estimate:** 2h
**Depends on:** #42"

# Phase 2: Token Service
gh issue create --title "T2.3.1: Generate RS256 key pair for JWT" --label "phase-2-backend,priority-p0" --body "## Task
Generate RS256 key pair and configure storage.

## Acceptance Criteria
- [ ] Private key secured
- [ ] Public key for verification
- [ ] Keys loaded from env/file

**Estimate:** 1h"

gh issue create --title "T2.3.2: Create access token generator (15 min expiry)" --label "phase-2-backend,priority-p0" --body "## Task
Create JWT access token generator.

## Payload
- sub: userId
- phone: phoneNumber
- iat, exp, jti

## Acceptance Criteria
- [ ] 15-minute expiry
- [ ] RS256 signed
- [ ] Unique jti

**Estimate:** 1h
**Depends on:** #47"

gh issue create --title "T2.3.3: Create refresh token generator (30 day expiry)" --label "phase-2-backend,priority-p0" --body "## Task
Create refresh token generator.

## Acceptance Criteria
- [ ] 30-day expiry
- [ ] Includes session ID
- [ ] Stored hash in database

**Estimate:** 1h
**Depends on:** #47"

gh issue create --title "T2.3.4: Implement token verification utility" --label "phase-2-backend,priority-p0" --body "## Task
Implement JWT token verification.

## Acceptance Criteria
- [ ] Verifies signature
- [ ] Checks expiration
- [ ] Returns decoded payload

**Estimate:** 1h
**Depends on:** #47"

gh issue create --title "T2.3.5: Create session repository" --label "phase-2-backend,priority-p0" --body "## Task
Create session repository for managing refresh tokens.

## Methods
- create(userId, tokenHash, deviceInfo)
- findByTokenHash(hash)
- revoke(sessionId)
- revokeAllForUser(userId)

## Acceptance Criteria
- [ ] All CRUD operations
- [ ] Properly indexed queries

**Estimate:** 2h
**Depends on:** #22"

gh issue create --title "T2.3.6: Implement token refresh logic" --label "phase-2-backend,priority-p0" --body "## Task
Implement token refresh with session validation.

## Flow
1. Validate refresh token
2. Check session exists and not expired
3. Generate new access token
4. Optionally rotate refresh token

## Acceptance Criteria
- [ ] Works correctly
- [ ] Detects revoked sessions
- [ ] Handles expired refresh tokens

**Estimate:** 2h
**Depends on:** #50, #51"

gh issue create --title "T2.3.7: Create auth middleware for protected routes" --label "phase-2-backend,priority-p0" --body "## Task
Create Fastify middleware for JWT authentication.

## Acceptance Criteria
- [ ] Extracts Bearer token
- [ ] Verifies and decodes
- [ ] Attaches user to request
- [ ] Returns 401 if invalid

**Estimate:** 2h
**Depends on:** #50"

gh issue create --title "T2.3.8: Write unit tests for token service" --label "phase-2-backend,priority-p0" --body "## Task
Write unit tests for token service.

## Acceptance Criteria
- [ ] Token generation tested
- [ ] Verification tested
- [ ] Refresh logic tested

**Estimate:** 2h
**Depends on:** #52"

# Phase 2: API Endpoints
gh issue create --title "T2.4.1: Create Zod schemas for auth requests/responses" --label "phase-2-backend,priority-p0" --body "## Task
Create Zod schemas for all auth endpoints.

## Schemas
- RequestOTPSchema
- VerifyOTPSchema
- RegisterSchema
- LoginSchema
- RefreshSchema

## Acceptance Criteria
- [ ] All schemas defined
- [ ] Phone number validation
- [ ] Exported types

**Estimate:** 1h"

gh issue create --title "T2.4.2: Implement POST /auth/otp/request endpoint" --label "phase-2-backend,priority-p0" --body "## Task
Implement OTP request endpoint.

## Response
\`\`\`json
{ \"success\": true, \"expiresIn\": 300, \"retryAfter\": 60 }
\`\`\`

## Acceptance Criteria
- [ ] Validates phone number
- [ ] Rate limited
- [ ] Returns retry info

**Estimate:** 1.5h
**Depends on:** #36, #55"

gh issue create --title "T2.4.3: Implement POST /auth/otp/verify endpoint" --label "phase-2-backend,priority-p0" --body "## Task
Implement OTP verification endpoint.

## Response (new user)
\`\`\`json
{ \"isNewUser\": true, \"registrationToken\": \"...\" }
\`\`\`

## Acceptance Criteria
- [ ] Returns isNewUser flag
- [ ] Provides registration token for new users
- [ ] Tracks attempts

**Estimate:** 1.5h
**Depends on:** #36, #55"

gh issue create --title "T2.4.4: Implement POST /auth/register endpoint" --label "phase-2-backend,priority-p0" --body "## Task
Implement user registration endpoint.

## Request
\`\`\`json
{ \"registrationToken\": \"...\", \"pin\": \"1234\", \"displayName\": \"Juan\" }
\`\`\`

## Acceptance Criteria
- [ ] Validates registration token
- [ ] Creates user with hashed PIN
- [ ] Returns tokens

**Estimate:** 2h
**Depends on:** #42, #48, #55"

gh issue create --title "T2.4.5: Implement POST /auth/login endpoint" --label "phase-2-backend,priority-p0" --body "## Task
Implement login endpoint.

## Request
\`\`\`json
{ \"phoneNumber\": \"+2975551234\", \"pin\": \"1234\" }
\`\`\`

## Acceptance Criteria
- [ ] Validates credentials
- [ ] Returns user + tokens
- [ ] Handles lockout

**Estimate:** 2h
**Depends on:** #42, #48, #55"

gh issue create --title "T2.4.6: Implement POST /auth/refresh endpoint" --label "phase-2-backend,priority-p0" --body "## Task
Implement token refresh endpoint.

## Acceptance Criteria
- [ ] Accepts refresh token
- [ ] Returns new access token
- [ ] Handles expired/revoked tokens

**Estimate:** 1.5h
**Depends on:** #52, #55"

gh issue create --title "T2.4.7: Implement POST /auth/logout endpoint" --label "phase-2-backend,priority-p0" --body "## Task
Implement logout endpoint.

## Acceptance Criteria
- [ ] Revokes current session
- [ ] Returns success
- [ ] Requires authentication

**Estimate:** 1h
**Depends on:** #51, #55"

gh issue create --title "T2.4.8: Implement POST /auth/logout-all endpoint" --label "phase-2-backend,priority-p1" --body "## Task
Implement logout from all devices.

## Acceptance Criteria
- [ ] Revokes all user sessions
- [ ] Sends notification (optional)

**Estimate:** 1h
**Depends on:** #51, #55"

gh issue create --title "T2.4.9: Create standardized error response format" --label "phase-2-backend,priority-p0" --body "## Task
Create consistent error response format.

## Format
\`\`\`json
{
  \"error\": \"ERROR_CODE\",
  \"message\": \"Human readable message\",
  \"details\": {}
}
\`\`\`

## Acceptance Criteria
- [ ] All errors follow format
- [ ] Error codes documented
- [ ] Includes request ID

**Estimate:** 1h
**Depends on:** #16"

gh issue create --title "T2.4.10: Write integration tests for auth endpoints" --label "phase-2-backend,priority-p0" --body "## Task
Write integration tests for all auth endpoints.

## Test Scenarios
- Full registration flow
- Login success/failure
- Token refresh
- Logout

## Acceptance Criteria
- [ ] All endpoints tested
- [ ] Uses test database
- [ ] CI compatible

**Estimate:** 4h
**Depends on:** #61"

echo "Phase 2 issues created!"
echo "Created all Phase 1 and Phase 2 issues. Phase 3 and 4 will be created in next batch."
