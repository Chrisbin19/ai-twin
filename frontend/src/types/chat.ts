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

export type AssistantMessage = {
    id: string
    role: "assistant"
    question: string // kept so a failed reply can be retried
    text: string
    status: ReplyStatus
    category: Category | null
    sentAt: Date
}

export type ChatMessage = VisitorMessage | AssistantMessage

/** An earlier message of the current chat, sent so the API can understand follow-up questions. */
export type HistoryItem = { role: "user" | "assistant"; text: string }

/** A saved chat, as listed in the sidebar. */
export type Conversation = { conversation_id: string; title: string; updated_at: string }

/** One message of a saved chat, as the API returns it. */
export type SavedMessage = {
    role: "user" | "assistant"
    category: Category | null
    content: string
    created_at: string
}

/** One line of the reply stream, in the order the API sends them. */
export type ChatEvent =
    | { type: "category"; category: Category }
    | { type: "text"; text: string }
    | { type: "done"; conversation_id?: string | null } // null when the chat could not be saved
    | { type: "error" }
