// Save as: src/types/chat.ts
export type Category =
    | "answered"
    | "greeting"
    | "emergency"
    | "needs_expert"
    | "out_of_scope"

export type ReplyStatus = "waiting" | "streaming" | "done" | "stopped" | "failed"

export type VisitorMessage = {
    id: string
    role: "visitor"
    text: string
    sentAt: Date
}

/** A document, and its page if it has pages, that an answer came from. */
export type Source = { name: string; page: number | null }

export type AssistantMessage = {
    id: string
    role: "assistant"
    question: string // kept so a failed reply can be retried
    text: string
    status: ReplyStatus
    category: Category | null
    sources: Source[]
    messageId: number | null // its id in the database; null until saved
    expertChatId: string | null // set once the question was sent to an expert
    sentAt: Date
}

export type ChatMessage = VisitorMessage | AssistantMessage

/** An earlier message of the current chat, sent so the API can understand follow-up questions. */
export type HistoryItem = { role: "user" | "assistant"; text: string }

/** A saved chat, as listed in the sidebar. */
export type Conversation = { conversation_id: string; title: string; updated_at: string }

/** One message of a saved chat, as the API returns it. */
export type SavedMessage = {
    message_id: number
    role: "user" | "assistant"
    category: Category | null
    content: string
    sources: Source[] | null
    expert_chat_id: string | null
    created_at: string
}

/** One line of the reply stream, in the order the API sends them. */
export type ChatEvent =
    | { type: "category"; category: Category }
    | { type: "text"; text: string }
    | { type: "sources"; sources: Source[] }
    // both ids are null when the chat could not be saved
    | { type: "done"; conversation_id?: string | null; message_id?: number | null }
    | { type: "error" }