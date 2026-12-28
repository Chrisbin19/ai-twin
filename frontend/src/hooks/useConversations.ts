import { useCallback, useEffect, useState } from "react"
import { deleteConversation, listConversations } from "../services/conversations"
import type { Conversation } from "../types/chat"

/** The saved chats shown in the sidebar. */
export function useConversations() {
    const [conversations, setConversations] = useState<Conversation[]>([])
    const [loadFailed, setLoadFailed] = useState(false)

    const refresh = useCallback(
        () =>
            listConversations()
                .then(latest => {
                    setConversations(latest)
                    setLoadFailed(false)
                })
                .catch(() => setLoadFailed(true)),
        []
    )

    useEffect(() => {
        void refresh()
    }, [refresh])

    const remove = async (id: string) => {
        await deleteConversation(id)
        setConversations(current => current.filter(chat => chat.conversation_id !== id))
    }

    return { conversations, loadFailed, refresh, remove }
}
