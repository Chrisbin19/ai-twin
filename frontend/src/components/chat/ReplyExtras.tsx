// Save as: src/components/chat/ReplyExtras.tsx
import { useContext, useState } from "react"
import { toast } from "sonner"
import { useAuth } from "../../auth/useAuth"
import type { AssistantMessage } from "../../types/chat"
import { ExpertChatContext } from "./expertChatContext"

/** Shown under a finished reply that the AI couldn't answer: how to get an answer from a person.
 *  The documents used are not shown for now, but they are still in message.sources. */
function ReplyExtras({ message }: { message: AssistantMessage }) {
    const { user } = useAuth()
    const expertChat = useContext(ExpertChatContext)
    const [isSending, setIsSending] = useState(false)

    if (message.status !== "done") return null

    const { id, messageId, expertChatId } = message
    if (message.category !== "needs_expert") return null

    const contactClinic = (
        <p className="px-2 py-0.5 -ml-2 bg-marker font-semibold">
            Please contact the clinic for help with this.
        </p>
    )   
    if(user?.role === "expert") return null
    if(!expertChat) return contactClinic

    const buttonStyle =
        "min-h-11 px-5 rounded bg-pine text-white font-semibold cursor-pointer hover:bg-pine-deep disabled:opacity-60 disabled:cursor-wait chat-focus"

    if (expertChatId) {
        return (
            <button type="button" onClick={() => expertChat.open(expertChatId)} className={buttonStyle}>
                Open expert chat
            </button>
        )
    }

    if (messageId === null) return contactClinic // it wasn't saved, so it can't be sent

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
        <div>
            <p className="mb-3 leading-relaxed text-muted">
                An expert can answer this. They will see your question and your username.
            </p>
            <button type="button" onClick={ask} disabled={isSending} className={buttonStyle}>
                {isSending ? "Sending..." : "Ask an expert"}
            </button>
        </div>
    )
}

export default ReplyExtras