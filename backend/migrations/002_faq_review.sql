-- Updates an existing database so closed expert chats can become reviewed FAQs. Run it once,
-- after 001. A new database doesn't need it, because schema.sql already has these columns.
BEGIN;

ALTER TABLE faq_entries
    ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    ADD COLUMN conversation_id UUID UNIQUE REFERENCES conversations(conversation_id) ON DELETE SET NULL;

CREATE INDEX faq_entries_expert_idx ON faq_entries (expert_id, status);

COMMIT;
