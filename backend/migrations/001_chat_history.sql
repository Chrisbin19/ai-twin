-- Updates an existing database so chats can be saved. Run it once.
-- A new database doesn't need it, because schema.sql already creates these tables.
-- The old tables are replaced, so it stops without changing anything if they hold data.
BEGIN;

LOCK TABLE conversations, messages IN ACCESS EXCLUSIVE MODE;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM conversations) OR EXISTS (SELECT 1 FROM messages) THEN
        RAISE EXCEPTION 'conversations or messages contain data, so nothing was changed';
    END IF;
END $$;

DROP TABLE messages;
DROP TABLE conversations;

-- one row per chat, with the AI twin (CHATBOT) or with a real expert (EXPERT)
CREATE TABLE conversations (
    conversation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    expert_id UUID REFERENCES users(user_id), -- empty for CHATBOT, which answers for every expert
    conversation_type VARCHAR(20) NOT NULL DEFAULT 'CHATBOT'
        CHECK (conversation_type IN ('CHATBOT', 'EXPERT')),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('ACTIVE', 'CLOSED')),
    title VARCHAR(80), -- shown in the sidebar; the start of the first question
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (conversation_type = 'CHATBOT' OR expert_id IS NOT NULL)
);

CREATE INDEX conversations_user_updated_idx ON conversations (user_id, updated_at DESC);

-- one row per message; message_id always increases, so it gives the order within a chat
CREATE TABLE messages (
    message_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    conversation_id UUID NOT NULL REFERENCES conversations(conversation_id) ON DELETE CASCADE,
    -- who wrote it: the chat's user_id, the AI twin, or the chat's expert_id
    role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'expert')),
    category VARCHAR(20), -- AI replies only, such as 'answered' or 'emergency'
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX messages_conversation_idx ON messages (conversation_id, message_id);

COMMIT;
