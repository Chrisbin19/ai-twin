<<<<<<< HEAD
import { apiFetch } from "../auth/api"
import type { ChatEvent } from "../types/chat"
=======
import type { ChatEvent, HistoryItem } from "../types/chat"
>>>>>>> origin/main
import { mockStreamReply } from "./chatMock"

// Mock replies are only possible in development, so a real visitor can never get one.
// To use them, set VITE_MOCK_CHAT=true in frontend/.env
export const MOCK_CHAT = import.meta.env.DEV && import.meta.env.VITE_MOCK_CHAT === "true"

/** Send a question and yield the reply piece by piece. The API sends one JSON object per line. */
export async function* streamReply(
    question: string,
    history: HistoryItem[],
    signal: AbortSignal
): AsyncGenerator<ChatEvent> {
    if (MOCK_CHAT) {
        yield* mockStreamReply(question, signal)
        return
    }

    const response = await apiFetch("/twin/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, history }),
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
