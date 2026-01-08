-- Migration: 003 - Contacts and Favorites
-- Description: Add contacts table for storing frequent payees

-- Create contacts table
CREATE TABLE IF NOT EXISTS contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    contact_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    phone_number VARCHAR(20) NOT NULL,
    display_name VARCHAR(100),
    is_favorite BOOLEAN DEFAULT false,
    times_paid INTEGER DEFAULT 0,
    last_paid_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Unique constraint: one contact per phone number per user
    CONSTRAINT unique_user_contact UNIQUE (user_id, phone_number)
);

-- Index for quick lookups
CREATE INDEX IF NOT EXISTS idx_contacts_user_id ON contacts(user_id);
CREATE INDEX IF NOT EXISTS idx_contacts_is_favorite ON contacts(user_id, is_favorite) WHERE is_favorite = true;
CREATE INDEX IF NOT EXISTS idx_contacts_phone ON contacts(phone_number);
CREATE INDEX IF NOT EXISTS idx_contacts_times_paid ON contacts(user_id, times_paid DESC);

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION update_contacts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_contacts_updated_at ON contacts;
CREATE TRIGGER trigger_contacts_updated_at
    BEFORE UPDATE ON contacts
    FOR EACH ROW
    EXECUTE FUNCTION update_contacts_updated_at();

-- Function to increment times_paid when a payment is made
CREATE OR REPLACE FUNCTION increment_contact_usage()
RETURNS TRIGGER AS $$
BEGIN
    -- When a participant is marked as paid, update the contact
    IF NEW.status = 'paid' AND OLD.status != 'paid' THEN
        UPDATE contacts
        SET 
            times_paid = times_paid + 1,
            last_paid_at = NOW()
        WHERE 
            user_id = (SELECT creator_id FROM payment_requests WHERE id = NEW.request_id)
            AND phone_number = NEW.phone_number;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_increment_contact_usage ON payment_participants;
CREATE TRIGGER trigger_increment_contact_usage
    AFTER UPDATE ON payment_participants
    FOR EACH ROW
    EXECUTE FUNCTION increment_contact_usage();

-- Comments
COMMENT ON TABLE contacts IS 'User contacts for payment requests';
COMMENT ON COLUMN contacts.contact_user_id IS 'Link to Pagami user if they have registered';
COMMENT ON COLUMN contacts.is_favorite IS 'Marked as favorite for quick access';
COMMENT ON COLUMN contacts.times_paid IS 'Number of times this contact has been paid';
