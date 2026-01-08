-- Payment Requests Migration
-- Phase 2: Payment Requests Feature

-- Payment request status enum
DO $$ BEGIN
  CREATE TYPE payment_request_status AS ENUM ('pending', 'paid', 'cancelled', 'expired');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Participant status enum
DO $$ BEGIN
  CREATE TYPE participant_status AS ENUM ('pending', 'paid', 'declined');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Currency enum
DO $$ BEGIN
  CREATE TYPE currency_type AS ENUM ('AWG', 'USD');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Payment Requests table
CREATE TABLE IF NOT EXISTS payment_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  creator_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
  currency currency_type NOT NULL DEFAULT 'AWG',
  description VARCHAR(200),
  status payment_request_status NOT NULL DEFAULT 'pending',
  share_code VARCHAR(12) UNIQUE NOT NULL,
  is_bill_split BOOLEAN DEFAULT false,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for payment_requests
CREATE INDEX IF NOT EXISTS idx_payment_requests_creator_id ON payment_requests(creator_id);
CREATE INDEX IF NOT EXISTS idx_payment_requests_status ON payment_requests(status);
CREATE INDEX IF NOT EXISTS idx_payment_requests_share_code ON payment_requests(share_code);
CREATE INDEX IF NOT EXISTS idx_payment_requests_created_at ON payment_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_requests_expires_at ON payment_requests(expires_at);

-- Payment Participants table (for bill splits and single requests)
CREATE TABLE IF NOT EXISTS payment_participants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id UUID NOT NULL REFERENCES payment_requests(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  phone_number VARCHAR(20) NOT NULL,
  amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
  status participant_status NOT NULL DEFAULT 'pending',
  paid_at TIMESTAMPTZ,
  reminder_sent_at TIMESTAMPTZ,
  reminder_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for payment_participants
CREATE INDEX IF NOT EXISTS idx_payment_participants_request_id ON payment_participants(request_id);
CREATE INDEX IF NOT EXISTS idx_payment_participants_user_id ON payment_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_participants_phone_number ON payment_participants(phone_number);
CREATE INDEX IF NOT EXISTS idx_payment_participants_status ON payment_participants(status);

-- Payment Links table (for tracking share link usage)
CREATE TABLE IF NOT EXISTS payment_links (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id UUID NOT NULL REFERENCES payment_requests(id) ON DELETE CASCADE,
  share_code VARCHAR(12) UNIQUE NOT NULL,
  view_count INTEGER DEFAULT 0,
  last_viewed_at TIMESTAMPTZ,
  share_method VARCHAR(20), -- whatsapp, sms, copy
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for payment_links
CREATE INDEX IF NOT EXISTS idx_payment_links_request_id ON payment_links(request_id);
CREATE INDEX IF NOT EXISTS idx_payment_links_share_code ON payment_links(share_code);

-- Payment Events table (for timeline tracking)
CREATE TABLE IF NOT EXISTS payment_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id UUID NOT NULL REFERENCES payment_requests(id) ON DELETE CASCADE,
  participant_id UUID REFERENCES payment_participants(id) ON DELETE SET NULL,
  event_type VARCHAR(50) NOT NULL, -- created, shared, viewed, reminded, paid, cancelled, expired
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for payment_events
CREATE INDEX IF NOT EXISTS idx_payment_events_request_id ON payment_events(request_id);
CREATE INDEX IF NOT EXISTS idx_payment_events_created_at ON payment_events(created_at DESC);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
DROP TRIGGER IF EXISTS update_payment_requests_updated_at ON payment_requests;
CREATE TRIGGER update_payment_requests_updated_at
  BEFORE UPDATE ON payment_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_payment_participants_updated_at ON payment_participants;
CREATE TRIGGER update_payment_participants_updated_at
  BEFORE UPDATE ON payment_participants
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to generate random share code
CREATE OR REPLACE FUNCTION generate_share_code()
RETURNS VARCHAR(12) AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  result VARCHAR(12) := '';
  i INTEGER;
BEGIN
  FOR i IN 1..12 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql;
