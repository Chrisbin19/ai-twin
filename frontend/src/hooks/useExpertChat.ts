// Save as: src/hooks/useExpertChat.ts
import { useCallback, useEffect, useRef, useState } from "react"
import { ApiError, closeExpertChat, loadExpertChat, sendExpertMessage } from "../services/expertChats"
import type { ExpertChatDetails, ExpertMessage } from "../types/expertChat"

const REFRESH_MS = 4_000

/** One open expert chat. Checks for new messages every few seconds until the chat is closed. */
export function useExpertChat(chatId: string, onChanged: () => void) {
    const [chat, setChat] = useState<ExpertChatDetails | null>(null)
    const [messages, setMessages] = useState<ExpertMessage[]>([])
    const [loadFailed, setLoadFailed] = useState(false)

    // Only loading moves this forward. If sending did too, a message the other person
    // wrote just before ours would be skipped.
    const lastLoadedId = useRef(0)

    const load = useCallback(async () => {
        const { messages: newer, ...details } = await loadExpertChat(chatId, lastLoadedId.current)
        for (const message of newer) {
            lastLoadedId.current = Math.max(lastLoadedId.current, message.message_id)
        }
        setChat(details)
        setLoadFailed(false)
        if (newer.length > 0) setMessages(current => merge(current, newer))
    }, [chatId])

    const isClosed = chat?.status === "CLOSED"

    useEffect(() => {
        if (isClosed) return

        let timer: ReturnType<typeof setTimeout> | undefined
        let stopped = false

        const check = async () => {
            try {
                if (!document.hidden || lastLoadedId.current === 0) await load()
            } catch (error) {
                if (stopped) return
                setLoadFailed(true)
                if (error instanceof ApiError && error.status === 404) return // it won't appear later
            }
            if (!stopped) timer = setTimeout(check, REFRESH_MS)
        }

        void check()
        return () => {
            stopped = true
            clearTimeout(timer)
        }
    }, [load, isClosed])

    const send = async (content: string) => {
        try {
            const message = await sendExpertMessage(chatId, content)
            setMessages(current => merge(current, [message]))
            onChanged()
        } catch (error) {
            // the other person closed the chat a moment ago, so show that
            if (error instanceof ApiError && error.status === 409) await load().catch(() => {})
            throw error
        }
    }

    const close = async () => {
        await closeExpertChat(chatId)
        await load()
        onChanged()
    }

    return { chat, messages, loadFailed, send, close }
}

/** Add new messages in order, each one only once. */
function merge(current: ExpertMessage[], added: ExpertMessage[]) {
    const known = new Set(current.map(message => message.message_id))
    return [...current, ...added.filter(message => !known.has(message.message_id))].sort(
        (a, b) => a.message_id - b.message_id
    )
}