import type { ChatEvent } from "../types/chat"
import { mockChatExists, mockStreamReply } from "./chatMock"

// Mock replies are only possible in development, so a real visitor can never get one.
// To use the real API in development, set VITE_MOCK_CHAT=false in frontend/.env
export const MOCK_CHAT = import.meta.env.DEV && import.meta.env.VITE_MOCK_CHAT !== "false"

/** Check that this expert has a chat. */
export async function chatExists(expertId: string, signal: AbortSignal): Promise<boolean> {
    if (MOCK_CHAT) return mockChatExists(expertId, signal)

    const response = await fetch(`/twins/${encodeURIComponent(expertId)}`, {
        credentials: "include",
        signal,
    })
    if (response.status === 404) return false
    if (!response.ok) throw new Error(`Could not load the chat (${response.status})`)
    return true
}

/** Send a question and yield the reply piece by piece. The API sends one JSON object per line. */
export async function* streamReply(
    expertId: string,
    question: string,
    signal: AbortSignal
): AsyncGenerator<ChatEvent> {
    if (MOCK_CHAT) {
        yield* mockStreamReply(question, signal)
        return
    }

    const response = await fetch(`/twins/${encodeURIComponent(expertId)}/chat`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
        signal,
    })
    if (!response.ok || !response.body) {
        throw new Error(`Could not send the question (${response.status})`)
    }

    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
    let buffer = ""
    while (true) {
        const { value, done } = await reader.read()
        buffer += value ?? ""

        const lines = buffer.split("\n")
        buffer = done ? "" : lines.pop() ?? "" // the last line may be incomplete
        for (const line of lines) {
            if (line.trim()) yield JSON.parse(line) as ChatEvent
        }
        if (done) return
    }
}
