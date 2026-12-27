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

/** One line of the reply stream, in the order the API sends them. */
export type ChatEvent =
    | { type: "category"; category: Category }
    | { type: "text"; text: string }
    | { type: "done" }
    | { type: "error" }
