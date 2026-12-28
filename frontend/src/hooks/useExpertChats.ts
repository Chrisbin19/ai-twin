// Save as: src/hooks/useExpertChats.ts
import { useCallback, useEffect, useState } from "react"
import { listExpertChats } from "../services/expertChats"
import type { ExpertChatSummary } from "../types/expertChat"

const REFRESH_MS = 10_000

/** The expert chats of the logged-in person */
export function useExpertChats() {
    const [chats, setChats] = useState<ExpertChatSummary[]>([])
    const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading")

    const refresh = useCallback(async () => {
        try {
            setChats(await listExpertChats())
            setStatus("ready")
        } catch {
            // keep showing the last list if only a later refresh fails
            setStatus(current => (current === "ready" ? current : "failed"))
        }
    }, [])

    useEffect(() => {
        void refresh()
        const timer = setInterval(() => {
            if (!document.hidden) void refresh()
        }, REFRESH_MS)
        return () => clearInterval(timer)
    }, [refresh])

    return { chats, status, refresh }
}