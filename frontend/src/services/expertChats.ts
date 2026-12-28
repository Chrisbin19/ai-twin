// Save as: src/services/expertChats.ts
import { apiFetch } from "../auth/api"
import type { ExpertChatDetails, ExpertChatSummary, ExpertMessage } from "../types/expertChat"

const URL = "/twin/expert-chats"

export class ApiError extends Error {
    status: number

    constructor(status: number, message: string) {
        super(message)
        this.status = status
    }
}

async function request(url: string, body?: object, method = body ? "POST" : "GET") {
    const response = await apiFetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
    })
    if (!response.ok) {
        const data = await response.json().catch(() => null)
        const message = typeof data?.detail === "string" ? data.detail : "Something went wrong"
        throw new ApiError(response.status, message)
    }
    return response.status === 204 ? null : response.json()
}

/** Send a needs_expert reply's question to an expert. Returns the id of the new chat. */
export async function askExpert(messageId: number): Promise<string> {
    return (await request(URL, { message_id: messageId })).conversation_id
}

export function listExpertChats(): Promise<ExpertChatSummary[]> {
    return request(URL)
}

/** Load a chat with only the messages newer than after. */
export function loadExpertChat(
    chatId: string,
    after: number
): Promise<ExpertChatDetails & { messages: ExpertMessage[] }> {
    return request(`${URL}/${chatId}?after=${after}`)
}

export function sendExpertMessage(chatId: string, content: string): Promise<ExpertMessage> {
    return request(`${URL}/${chatId}/messages`, { content })
}

export async function closeExpertChat(chatId: string): Promise<void> {
    await request(`${URL}/${chatId}/close`, undefined, "POST")
}