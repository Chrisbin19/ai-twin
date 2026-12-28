import { apiFetch } from "../auth/api"
import type { Conversation, SavedMessage } from "../types/chat"
import { MOCK_CHAT } from "./chat"

const BASE = "/twin/conversations"

/** The user's latest saved chats, last used first. */
export async function listConversations(): Promise<Conversation[]> {
    if (MOCK_CHAT) return [] // sample replies are not saved
    return (await request(BASE)).json()
}

export async function loadMessages(id: string, signal: AbortSignal): Promise<SavedMessage[]> {
    return (await request(`${BASE}/${id}/messages`, { signal })).json()
}

export async function deleteConversation(id: string): Promise<void> {
    await request(`${BASE}/${id}`, { method: "DELETE" })
}

async function request(url: string, options?: RequestInit) {
    const response = await apiFetch(url, options) // renews an expired login
    if (!response.ok) throw new Error(`Request failed (${response.status})`)
    return response
}
