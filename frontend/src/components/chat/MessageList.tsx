import type { AssistantMessage, ChatMessage } from "../../types/chat"
import MessageBubble from "./MessageBubble"

type Props = {
    messages: ChatMessage[]
    canRetry: boolean
    onRetry: (reply: AssistantMessage) => void
}

function MessageList({ messages, canRetry, onRetry }: Props) {
    return (
        <>
            {/* Questions on the right, answers on the left, like the expert chat */}
            <ol className="w-full max-w-3xl mx-auto px-4 sm:px-8 pt-8 pb-16 flex flex-col gap-5">
                {messages.map(message => (
                    <MessageBubble key={message.id} message={message} canRetry={canRetry} onRetry={onRetry} />
                ))}
            </ol>

            {/* Read out once a reply is complete, instead of word by word */}
            <p className="sr-only" aria-live="polite">{announcement(messages.at(-1))}</p>
        </>
    )
}

function announcement(message: ChatMessage | undefined) {
    if (message?.role !== "assistant" || message.category === "emergency") return "" // the emergency card announces itself
    if (message.status === "failed") return "The reply failed. You can try again."
    if (message.status === "done") return message.text
    return ""
}

export default MessageList