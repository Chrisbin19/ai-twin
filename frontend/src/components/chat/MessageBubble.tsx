import { useEffect, useState } from "react"
import { toast } from "sonner"
import type { AssistantMessage, ChatMessage } from "../../types/chat"
import EmergencyCard from "./EmergencyCard"
import TypingIndicator from "./TypingIndicator"
import { CheckIcon, CopyIcon } from "./icons"

type Props = {
    message: ChatMessage
    canRetry: boolean
    onRetry: (reply: AssistantMessage) => void
}

function MessageBubble({ message, canRetry, onRetry }: Props) {
    if (message.role === "visitor") {
        return (
            <li className="chat-row min-w-0">
                <span className="sr-only">You asked:</span>
                <p className="@3xl:pt-0.5 text-lg @3xl:text-[1.0625rem] font-bold leading-snug whitespace-pre-wrap wrap-anywhere">
                    {message.text}
                </p>
                <Time date={message.sentAt} />
            </li>
        )
    }

    const { status, category, text } = message
    const isEmergency = category === "emergency"
    const showText = !isEmergency && (text || status === "waiting")

    return (
        <li className="chat-row min-w-0 pt-1 @3xl:pt-0 pb-7 flex flex-col items-start gap-3">
            <span className="sr-only">Assistant:</span>

            {isEmergency && <EmergencyCard text={text} />}

            {showText && (
                <div className="max-w-[68ch] text-[1.0625rem] leading-[1.65] whitespace-pre-wrap wrap-anywhere">
                    {text ? text.trimEnd() : <TypingIndicator />}
                    {status === "streaming" && <span className="chat-cursor" aria-hidden="true" />}
                </div>
            )}

            {category === "needs_expert" && status === "done" && (
                <p className="px-2 py-0.5 -ml-2 bg-marker font-semibold">
                    Please contact the clinic for help with this.
                </p>
            )}

            {status === "stopped" && <p className="text-sm text-muted">You stopped this reply.</p>}

            {status === "failed" && (
                <div className="w-full max-w-[68ch] p-5 bg-white border border-line-strong rounded-md">
                    <p className="font-bold">
                        {text ? "The reply was cut off" : "The reply didn't come through"}
                    </p>
                    <p className="mt-1 text-muted leading-relaxed">
                        Try again in a moment. In an emergency, call{" "}
                        <a href="tel:112" className="font-semibold text-ink underline underline-offset-2 chat-focus">112</a>, or{" "}
                        <a href="tel:108" className="font-semibold text-ink underline underline-offset-2 chat-focus">108</a> for an ambulance.
                    </p>
                    <button
                        type="button"
                        disabled={!canRetry}
                        onClick={() => onRetry(message)}
                        className="mt-4 min-h-11 px-5 rounded bg-pine text-white font-semibold cursor-pointer hover:bg-pine-deep disabled:opacity-50 disabled:pointer-events-none chat-focus"
                    >
                        Try again
                    </button>
                </div>
            )}

            {status === "done" && (
                <div className="chat-reveal flex items-center gap-4 text-sm text-muted">
                    <CopyButton text={text.trimEnd()} />
                    <time>{formatTime(message.sentAt)}</time>
                </div>
            )}
        </li>
    )
}

function CopyButton({ text }: { text: string }) {
    const [copied, setCopied] = useState(false)

    useEffect(() => {
        if (!copied) return
        const timer = setTimeout(() => setCopied(false), 2000)
        return () => clearTimeout(timer)
    }, [copied])

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text)
            setCopied(true)
        } catch {
            toast.error("Couldn't copy the reply.")
        }
    }

    return (
        <button
            type="button"
            onClick={copy}
            className="min-h-8 px-2 -ml-2 rounded flex items-center gap-1.5 font-semibold cursor-pointer hover:bg-shade hover:text-ink chat-focus"
        >
            {copied ? <CheckIcon className="w-4 h-4" /> : <CopyIcon className="w-4 h-4" />}
            {copied ? "Copied" : "Copy"}
        </button>
    )
}

function Time({ date }: { date: Date }) {
    return <time className="chat-reveal block mt-1 text-sm text-muted">{formatTime(date)}</time>
}

function formatTime(date: Date) {
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
}

export default MessageBubble
