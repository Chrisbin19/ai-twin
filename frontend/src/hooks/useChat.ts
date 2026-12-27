import { useCallback, useEffect, useRef, useState } from "react"
import { streamReply } from "../services/chat"
import type { AssistantMessage, ChatMessage } from "../types/chat"

const TIMEOUT_MS = 20_000 // give up after this long without anything new
const STOPPED = "stopped"

export function useChat(expertId: string) {
    const [messages, setMessages] = useState<ChatMessage[]>([])
    const activeRequest = useRef<AbortController | null>(null)

    const cancel = useCallback(() => {
        activeRequest.current?.abort(STOPPED)
        activeRequest.current = null
    }, [])

    // leaving the page cancels the reply in progress
    useEffect(() => cancel, [cancel])

    const runReply = async (replyId: string, question: string) => {
        const update = (change: (reply: AssistantMessage) => Partial<AssistantMessage>) =>
            setMessages(current =>
                current.map(message =>
                    message.id === replyId && message.role === "assistant"
                        ? { ...message, ...change(message) }
                        : message
                )
            )

        const controller = new AbortController()
        activeRequest.current = controller

        let timer: ReturnType<typeof setTimeout> | undefined
        const restartTimer = () => {
            clearTimeout(timer)
            timer = setTimeout(() => controller.abort("timeout"), TIMEOUT_MS)
        }

        restartTimer()
        try {
            let hasText = false
            let finished = false

            for await (const event of streamReply(expertId, question, controller.signal)) {
                controller.signal.throwIfAborted()
                restartTimer()

                if (event.type === "error") throw new Error("The reply failed")
                if (event.type === "category") update(() => ({ category: event.category }))
                if (event.type === "text") {
                    hasText = true
                    update(reply => ({ text: reply.text + event.text, status: "streaming" }))
                }
                if (event.type === "done") {
                    finished = true
                    break
                }
            }

            // a stream that ends early must not look like a complete answer
            if (!finished || !hasText) throw new Error("The reply was incomplete")
            update(() => ({ status: "done" }))
        } catch {
            const stopped = controller.signal.reason === STOPPED
            update(() => ({ status: stopped ? "stopped" : "failed" }))
        } finally {
            clearTimeout(timer)
            if (activeRequest.current === controller) activeRequest.current = null
        }
    }

    const send = (text: string) => {
        const question = text.trim()
        if (!question || activeRequest.current) return

        const reply: AssistantMessage = {
            id: newId(),
            role: "assistant",
            question,
            text: "",
            status: "waiting",
            category: null,
            sentAt: new Date(),
        }
        setMessages(current => [
            ...current,
            { id: newId(), role: "visitor", text: question, sentAt: new Date() },
            reply,
        ])
        void runReply(reply.id, question)
    }

    const retry = (reply: AssistantMessage) => {
        if (activeRequest.current) return

        setMessages(current =>
            current.map(message =>
                message.id === reply.id
                    ? { ...reply, text: "", status: "waiting", category: null, sentAt: new Date() }
                    : message
            )
        )
        void runReply(reply.id, reply.question)
    }

    const reset = () => {
        cancel()
        setMessages([])
    }

    const isReplying = messages.some(
        message =>
            message.role === "assistant" &&
            (message.status === "waiting" || message.status === "streaming")
    )

    return { messages, isReplying, send, stop: cancel, retry, reset }
}

let lastId = 0

function newId() {
    lastId += 1
    return `message-${lastId}`
}
