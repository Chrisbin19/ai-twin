// Save as: src/components/chat/ReplyExtras.tsx
import { useContext, useState } from "react"
import { toast } from "sonner"
import { useAuth } from "../../auth/AuthContext"
import type { AssistantMessage } from "../../types/chat"
import { ExpertChatContext } from "./expertChatContext"

/** Shown under a finished reply: where the answer came from, or a button to ask an expert. */
function ReplyExtras({ message }: { message: AssistantMessage }) {
    const { user } = useAuth()
    const expertChat = useContext(ExpertChatContext)
    const [isSending, setIsSending] = useState(false)

    if (message.status !== "done") return null

    if (message.sources.length > 0) {
        return (
            <div className="mt-3 text-sm text-gray-600">
                <p className="font-medium">Sources</p>
                <ul className="mt-1 flex flex-col gap-0.5">
                    {message.sources.map(({ name, page }) => (
                        <li key={`${name}-${page}`} className="wrap-anywhere">
                            {name}{page ? `, page ${page}` : ""}
                        </li>
                    ))}
                </ul>
            </div>
        )
    }

    const { id, messageId, expertChatId } = message
    if (message.category !== "needs_expert" || !expertChat || user?.role === "expert") return null

    const buttonStyle =
        "mt-3 min-h-11 px-5 rounded bg-[#251447] text-white text-sm font-semibold cursor-pointer hover:bg-[#3b2468] disabled:opacity-60 disabled:cursor-wait chat-focus"

    if (expertChatId) {
        return (
            <button type="button" onClick={() => expertChat.open(expertChatId)} className={buttonStyle}>
                Open expert chat
            </button>
        )
    }

    if (messageId === null) return null // it wasn't saved, so it can't be sent

    const ask = async () => {
        setIsSending(true)
        try {
            await expertChat.ask(id, messageId)
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Couldn't send your question")
            setIsSending(false)
        }
    }

    return (
        <div className="mt-3">
            <p className="text-sm text-gray-600">
                An expert can answer this. They will see your question and your username.
            </p>
            <button type="button" onClick={ask} disabled={isSending} className={buttonStyle}>
                {isSending ? "Sending..." : "Ask an expert"}
            </button>
        </div>
    )
}

export default ReplyExtras