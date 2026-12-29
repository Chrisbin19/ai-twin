CREATE TABLE users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(320) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    description TEXT,
    role VARCHAR(20) NOT NULL DEFAULT 'visitor'
        CHECK (role IN ('expert', 'admin', 'visitor')),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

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
    closed_by UUID REFERENCES users(user_id), -- the user or expert who closed it
    closed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (conversation_type = 'CHATBOT' OR expert_id IS NOT NULL)
);

CREATE INDEX conversations_user_updated_idx ON conversations (user_id, updated_at DESC);
CREATE INDEX conversations_expert_updated_idx ON conversations (expert_id, updated_at DESC);

-- one row per message; message_id always increases, so it gives the order within a chat
CREATE TABLE messages (
    message_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    conversation_id UUID NOT NULL REFERENCES conversations(conversation_id) ON DELETE CASCADE,
    -- who wrote it: the chat's user_id, the AI twin, or the chat's expert_id
    role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'expert')),
    category VARCHAR(20), -- AI replies only: 'answered', 'not_covered', 'unrelated' or 'unclear'
    content TEXT NOT NULL,
    sources JSONB, -- AI replies only: the documents and pages used
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX messages_conversation_idx ON messages (conversation_id, message_id);

-- EXPERT chats only: the 'not_covered' AI reply this chat was started from
ALTER TABLE conversations
    ADD COLUMN forwarded_from BIGINT UNIQUE REFERENCES messages(message_id) ON DELETE SET NULL;

CREATE TABLE faq_entries (
    faq_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    expert_id UUID NOT NULL REFERENCES users(user_id),
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    -- drafted by the LLM as PENDING; the AI twin only uses APPROVED ones
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    -- the expert chat it was drafted from, at most one FAQ per chat
    conversation_id UUID UNIQUE REFERENCES conversations(conversation_id) ON DELETE SET NULL
);

CREATE INDEX faq_entries_expert_idx ON faq_entries (expert_id, status);

CREATE TABLE documents (
    document_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    expert_id UUID NOT NULL REFERENCES users(user_id),
    name VARCHAR(255) NOT NULL,
    visibility VARCHAR(20) NOT NULL DEFAULT 'PRIVATE'
        CHECK (visibility IN ('PUBLIC', 'PRIVATE')),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE audit_logs (
    log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES users(user_id),
    action VARCHAR(100) NOT NULL check(action in('delete','toggle_public', 'toggle_private', 'upload')),
    document_id UUID REFERENCES documents(document_id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE refresh_tokens (
    token_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);