// Save as: src/types/expertChat.ts
export type ExpertChatStatus = "ACTIVE" | "CLOSED"

/** A chat between a user and an expert, as listed for either of them. */
export type ExpertChatSummary = {
    conversation_id: string
    title: string
    status: ExpertChatStatus
    created_at: string
    updated_at: string
    user_name: string
    expert_name: string
    last_role: "user" | "expert" | null // who wrote last
    last_message: string | null
}

export type ExpertMessage = {
    message_id: number
    role: "user" | "expert"
    content: string
    created_at: string
}

export type ExpertChatDetails = {
    conversation_id: string
    title: string
    status: ExpertChatStatus
    closed_at: string | null
    closed_by: "user" | "expert" | null
    user_name: string
    expert_name: string
}