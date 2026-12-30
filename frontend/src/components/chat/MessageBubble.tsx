import { useEffect, useState } from "react"
import { toast } from "sonner"
import type { AssistantMessage, ChatMessage } from "../../types/chat"
import EmergencyCard from "./EmergencyCard"
import ReplyExtras from "./ReplyExtras"
import ReplyText from "./ReplyText"
import TypingIndicator from "./TypingIndicator"
import { CheckIcon, CopyIcon } from "./icons"

type Props = {
    message: ChatMessage
    canRetry: boolean
    onRetry: (reply: AssistantMessage) => void
}

const timeFormat = new Intl.DateTimeFormat(undefined, {
    day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
})

function MessageBubble({ message, canRetry, onRetry }: Props) {
    if (message.role === "visitor") {
        return (
            <li className="chat-row min-w-0 max-w-[min(85%,42rem)] self-end flex flex-col items-end">
                <p className="px-5 py-3 rounded-2xl rounded-br-sm border border-white/70 bg-[#78b898]/35 text-[1.0625rem] leading-relaxed whitespace-pre-wrap wrap-anywhere">
                    <span className="sr-only">You asked: </span>
                    {message.text}
                </p>
                <Time date={message.sentAt} className="mt-1" />
            </li>
        )
    }

    const { status, category, text } = message
    const isEmergency = category === "emergency"
    const showText = !isEmergency && (text || status === "waiting")

    return (
        <li className="chat-row w-full min-w-0 flex flex-col items-start gap-2">
            <span className="sr-only">Assistant:</span>

            {isEmergency && (
                <div className="self-center w-full max-w-2xl">
                    <EmergencyCard text={text} />
                </div>
            )}

            {showText && (
                <div className="max-w-[min(85%,42rem)] px-5 py-3 rounded-2xl rounded-bl-sm border border-white/85 bg-white/50 shadow-[0_8px_30px_rgb(22_63_55/0.07)] text-[1.0625rem] leading-relaxed wrap-anywhere">
                    {text ? <ReplyText text={text} isStreaming={status === "streaming"} /> : <TypingIndicator />}
                </div>
            )}

            <ReplyExtras message={message} />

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

            {status === "done" && !isEmergency && (
                <div className="-mt-1.5 flex items-center gap-4 text-sm text-muted">
                    <Time date={message.sentAt} />
                    <span className="chat-reveal">
                        <CopyButton text={text.trimEnd().replaceAll("**", "")} />
                    </span>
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

function Time({ date, className = "" }: { date: Date; className?: string }) {
    return (
        <time dateTime={date.toISOString()} className={`block text-xs text-muted ${className}`}>
            {timeFormat.format(date)}
        </time>
    )
}

export default MessageBubble