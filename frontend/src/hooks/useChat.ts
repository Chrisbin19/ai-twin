// Save as: src/hooks/useChat.ts
import { useCallback, useEffect, useRef, useState } from "react"
import { streamReply } from "../services/chat"
import { loadMessages } from "../services/conversations"
import type { AssistantMessage, ChatMessage, HistoryItem, SavedMessage } from "../types/chat"

const TIMEOUT_MS = 20_000 // give up after this long without anything new
const STOPPED = "stopped"
const HISTORY_SIZE = 6 // the API accepts at most 6 messages of 2000 characters
const HISTORY_TEXT_LENGTH = 2000

/** onSaved runs after a question and its reply have been saved. */
export function useChat(onSaved: () => void) {
    const [messages, setMessages] = useState<ChatMessage[]>([])
    const [conversationId, setConversationId] = useState<string | null>(null) // null until saved
    const [isOpening, setIsOpening] = useState(false)
    const activeRequest = useRef<AbortController | null>(null)

    const cancel = useCallback(() => {
        activeRequest.current?.abort(STOPPED)
        activeRequest.current = null
    }, [])

    // leaving the page cancels the reply in progress
    useEffect(() => cancel, [cancel])

    const runReply = async (replyId: string, question: string, history: HistoryItem[]) => {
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

            for await (const event of streamReply(question, history, conversationId, controller.signal)) {
                controller.signal.throwIfAborted()
                restartTimer()

                if (event.type === "error") throw new Error("The reply failed")
                if (event.type === "category") update(() => ({ category: event.category }))
                if (event.type === "text") {
                    hasText = true
                    update(reply => ({ text: reply.text + event.text, status: "streaming" }))
                }
                if (event.type === "sources") update(() => ({ sources: event.sources }))
                if (event.type === "done") {
                    finished = true
                    update(() => ({ messageId: event.message_id ?? null }))
                    if (event.conversation_id) {
                        setConversationId(event.conversation_id)
                        onSaved()
                    }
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
            sources: [],
            messageId: null,
            expertChatId: null,
            sentAt: new Date(),
        }
        setMessages(current => [
            ...current,
            { id: newId(), role: "visitor", text: question, sentAt: new Date() },
            reply,
        ])
        void runReply(reply.id, question, toHistory(messages))
    }

    const retry = (reply: AssistantMessage) => {
        if (activeRequest.current) return

        setMessages(current =>
            current.map(message =>
                message.id === reply.id
                    ? {
                        ...reply,
                        text: "",
                        status: "waiting",
                        category: null,
                        sources: [],
                        messageId: null,
                        sentAt: new Date(),
                    }
                    : message
            )
        )
        // leave out this reply and the question above it
        const index = messages.findIndex(message => message.id === reply.id)
        const earlier = messages.slice(0, Math.max(index - 1, 0))
        void runReply(reply.id, reply.question, toHistory(earlier))
    }

    /** Remember that a reply's question was sent to an expert. */
    const linkExpertChat = (replyId: string, expertChatId: string) => {
        setMessages(current =>
            current.map(message =>
                message.id === replyId && message.role === "assistant"
                    ? { ...message, expertChatId }
                    : message
            )
        )
    }

    const reset = () => {
        cancel()
        setMessages([])
        setConversationId(null)
    }

    /** Show a saved chat. Follow-up questions then use its last messages. */
    const open = async (id: string) => {
        cancel()
        const controller = new AbortController()
        activeRequest.current = controller
        setIsOpening(true)
        try {
            const saved = await loadMessages(id, controller.signal)
            if (controller.signal.aborted) return
            setMessages(fromSaved(saved))
            setConversationId(id)
        } catch (error) {
            // another chat was opened meanwhile, so this one no longer matters
            if (!controller.signal.aborted) throw error
        } finally {
            if (activeRequest.current === controller) activeRequest.current = null
            if (!activeRequest.current) setIsOpening(false)
        }
    }

    const isReplying = messages.some(
        message =>
            message.role === "assistant" &&
            (message.status === "waiting" || message.status === "streaming")
    )

    return {
        messages, conversationId, isReplying, isOpening,
        send, stop: cancel, retry, reset, open, linkExpertChat,
    }
}

/** The last few messages of this chat, without replies that failed or were stopped. */
function toHistory(messages: ChatMessage[]): HistoryItem[] {
    return messages
        .filter(message => message.role === "visitor" || message.status === "done")
        .slice(-HISTORY_SIZE)
        .map(message => ({
            role: message.role === "visitor" ? "user" : "assistant",
            text: message.text.slice(0, HISTORY_TEXT_LENGTH),
        }))
}

function fromSaved(saved: SavedMessage[]): ChatMessage[] {
    let question = ""
    return saved.map(({ message_id, role, category, content, sources, expert_chat_id, created_at }) => {
        const shared = { id: newId(), text: content, sentAt: new Date(created_at) }
        if (role === "user") {
            question = content
            return { ...shared, role: "visitor" }
        }
        return {
            ...shared,
            role: "assistant",
            question,
            category,
            sources: sources ?? [],
            messageId: message_id,
            expertChatId: expert_chat_id,
            status: "done",
        }
    })
}

let lastId = 0

function newId() {
    lastId += 1
    return `message-${lastId}`
}