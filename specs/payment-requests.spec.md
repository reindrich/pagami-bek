# Payment Requests - Feature Specification

## Overview

Payment Requests is the core feature of Pagami-Bek, enabling users to request money from others and split bills among multiple people.

## Functional Requirements

### FR-PR-001: Create Single Payment Request
**As a user**, I want to create a payment request for a specific amount **so that** I can request money from someone.

**Acceptance Criteria:**
- User can enter amount in AWG or USD
- User can add an optional description (max 200 chars)
- User can optionally specify recipient phone number
- System generates unique shareable link
- Request expires after 30 days by default
- Minimum amount: 1 AWG / 0.50 USD
- Maximum amount: 10,000 AWG / 5,600 USD

### FR-PR-002: Bill Splitting
**As a user**, I want to split a bill among multiple people **so that** everyone pays their fair share.

**Acceptance Criteria:**
- User enters total amount
- User adds 2-10 participants (phone numbers or select from contacts)
- Split options:
  - Equal split (default)
  - Custom amounts per participant
- Each participant receives individual payment request
- Creator can see all participants' payment status

### FR-PR-003: Share Payment Request
**As a user**, I want to share my payment request **so that** the recipient can easily pay.

**Acceptance Criteria:**
- Share via WhatsApp (pre-formatted message with link)
- Share via SMS (message with link)
- Copy link to clipboard
- Share generates tracking event
- Deep link opens app if installed, web page if not

### FR-PR-004: View My Requests
**As a user**, I want to see all payment requests I've created **so that** I can track who owes me money.

**Acceptance Criteria:**
- List view of all sent requests
- Filter by status: All, Pending, Paid, Expired
- Sort by: Date (newest first), Amount, Status
- Show: Amount, Description, Recipient, Status, Date
- Pull-to-refresh updates list

### FR-PR-005: View Received Requests
**As a user**, I want to see payment requests sent to me **so that** I know what I owe.

**Acceptance Criteria:**
- List view of received requests
- Filter by status: All, Pending, Paid
- Show: Amount, Description, Sender, Date
- Quick action to mark as paid (Phase 3: actual payment)

### FR-PR-006: Request Details
**As a user**, I want to see details of a specific request **so that** I can see full information.

**Acceptance Criteria:**
- Show full description
- Show requester profile (name, photo, phone)
- Show payment status and history
- Show all participants (for bill splits)
- Share button to re-share request
- Cancel button (for unpaid requests)

### FR-PR-007: Send Reminder
**As a user**, I want to send a reminder for unpaid requests **so that** I can prompt people to pay.

**Acceptance Criteria:**
- Reminder button on pending requests
- Re-sends notification to recipient
- Limit: 1 reminder per 24 hours per request
- Reminder includes friendly message with amount

### FR-PR-008: Cancel Request
**As a user**, I want to cancel a payment request **so that** I can remove requests I no longer need.

**Acceptance Criteria:**
- Only unpaid requests can be cancelled
- Recipient is notified of cancellation
- Request marked as "Cancelled" (soft delete)
- Shareable link becomes invalid

## Non-Functional Requirements

### NFR-PR-001: Performance
- Request creation < 500ms
- Request list loads < 1s (first 20 items)
- Pagination for large lists

### NFR-PR-002: Scalability
- Support 100,000+ payment requests
- Efficient querying with proper indexes

### NFR-PR-003: Security
- Shareable links are cryptographically random
- Rate limiting on request creation (10/hour)
- Validate amounts server-side

## Data Model

### PaymentRequest
| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Primary key |
| creator_id | UUID | FK to users |
| amount | DECIMAL(10,2) | Request amount |
| currency | VARCHAR(3) | AWG or USD |
| description | VARCHAR(200) | Optional note |
| status | ENUM | pending, paid, cancelled, expired |
| share_code | VARCHAR(12) | Unique share code for URL |
| expires_at | TIMESTAMP | Expiration date |
| created_at | TIMESTAMP | Creation date |
| updated_at | TIMESTAMP | Last update |

### PaymentParticipant
| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Primary key |
| request_id | UUID | FK to payment_requests |
| user_id | UUID | FK to users (nullable) |
| phone_number | VARCHAR(20) | Participant phone |
| amount | DECIMAL(10,2) | Amount owed |
| status | ENUM | pending, paid, declined |
| paid_at | TIMESTAMP | When marked as paid |
| reminder_sent_at | TIMESTAMP | Last reminder |
| created_at | TIMESTAMP | Creation date |

### PaymentLink
| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Primary key |
| request_id | UUID | FK to payment_requests |
| share_code | VARCHAR(12) | URL-safe code |
| views | INTEGER | Link view count |
| created_at | TIMESTAMP | Creation date |

## API Endpoints

### POST /requests
Create new payment request.

**Request:**
```json
{
  "amount": 50.00,
  "currency": "AWG",
  "description": "Dinner at Papillon",
  "participants": [
    { "phoneNumber": "+2975551234" }
  ]
}
```

**Response:** `201 Created`
```json
{
  "id": "uuid",
  "amount": 50.00,
  "currency": "AWG",
  "description": "Dinner at Papillon",
  "status": "pending",
  "shareUrl": "https://pagami.aw/p/abc123xyz",
  "participants": [...],
  "expiresAt": "2025-02-11T...",
  "createdAt": "2025-01-12T..."
}
```

### GET /requests
List user's created requests.

**Query Params:**
- `status`: pending, paid, expired, cancelled
- `page`: Page number (default 1)
- `limit`: Items per page (default 20, max 50)

### GET /requests/received
List requests received by user.

### GET /requests/:id
Get request details.

### PATCH /requests/:id
Update request (cancel or update description).

### POST /requests/:id/remind
Send reminder to participant(s).

### POST /requests/:id/share
Generate/refresh share link.

### GET /p/:shareCode
Public endpoint to view payment request (for share links).

## User Interface

### Create Request Screen
1. Amount input (large, prominent)
2. Currency toggle (AWG/USD)
3. Description input (optional)
4. "Add people" button
5. Split type selector (equal/custom)
6. "Create Request" button
7. Success: Show share options

### Request List Screen (Tab: Sent)
1. Segment control: Sent | Received
2. Filter chips: All, Pending, Paid
3. Request cards with status indicator
4. Pull-to-refresh
5. FAB: Create new request

### Request Detail Screen
1. Amount (large)
2. Status badge
3. Description
4. Participants list with status
5. Actions: Share, Remind, Cancel
6. Timeline of events

## Success Metrics
- Requests created per user
- Share rate (% of requests shared)
- Completion rate (% marked as paid)
- Time to completion (request → paid)
- Reminder effectiveness (paid after reminder)

---

## Implementation Tasks

### Backend Tasks
1. [ ] Create database migration for new tables
2. [ ] Implement PaymentRequestRepository
3. [ ] Implement PaymentParticipantRepository
4. [ ] Create POST /requests endpoint
5. [ ] Create GET /requests endpoint with filters
6. [ ] Create GET /requests/received endpoint
7. [ ] Create GET /requests/:id endpoint
8. [ ] Create PATCH /requests/:id endpoint
9. [ ] Create POST /requests/:id/remind endpoint
10. [ ] Create GET /p/:shareCode public endpoint
11. [ ] Add rate limiting for request creation
12. [ ] Implement expiration job (mark expired requests)

### Mobile Tasks
1. [ ] Create Request screen UI
2. [ ] Implement amount input with currency toggle
3. [ ] Add participant picker
4. [ ] Implement split type selector
5. [ ] Create success/share modal
6. [ ] Request List screen (Sent tab)
7. [ ] Request List screen (Received tab)
8. [ ] Request Detail screen
9. [ ] Share functionality (WhatsApp, SMS, Copy)
10. [ ] Pull-to-refresh and pagination
11. [ ] Empty states and loading states
