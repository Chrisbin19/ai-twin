import { useEffect, useState } from "react"
import { toast } from "sonner"
import type { AssistantMessage, ChatMessage } from "../../types/chat"
import EmergencyCard from "./EmergencyCard"
import TypingIndicator from "./TypingIndicator"
import { CheckIcon, CopyIcon, RetryIcon } from "./icons"

type Props = {
    message: ChatMessage
    canRetry: boolean
    onRetry: (reply: AssistantMessage) => void
}

function MessageBubble({ message, canRetry, onRetry }: Props) {
    if (message.role === "visitor") {
        return (
            <li className="chat-row chat-enter flex flex-col items-end">
                <span className="sr-only">You said:</span>
                <p className="max-w-[85%] sm:max-w-[75%] px-4 py-3 rounded-2xl rounded-br-md bg-violet-600 text-white text-[15px] leading-relaxed whitespace-pre-wrap wrap-anywhere">
                    {message.text}
                </p>
                <Time date={message.sentAt} />
            </li>
        )
    }

    const { status, category, text } = message
    const isEmergency = category === "emergency"
    const showCard = !isEmergency && (text || status === "waiting")

    return (
        <li className="chat-row chat-enter flex items-start gap-3">
            <span className="hidden sm:flex w-8 h-8 mt-1 shrink-0 rounded-lg bg-violet-100 text-violet-700 items-center justify-center" aria-hidden="true">
                ✧
            </span>

            <div className="min-w-0 flex-1 flex flex-col items-start gap-2">
                <span className="sr-only">Assistant:</span>

                {isEmergency && <div className="w-full"><EmergencyCard text={text} /></div>}

                {showCard && (
                    <div className="max-w-full px-4 py-3 bg-white border border-gray-200 rounded-2xl rounded-tl-md text-[15px] text-gray-800 leading-relaxed whitespace-pre-wrap wrap-anywhere">
                        {text ? text.trimEnd() : <TypingIndicator />}
                        {status === "streaming" && <span className="chat-cursor" aria-hidden="true" />}
                    </div>
                )}

                {category === "needs_expert" && status === "done" && (
                    <p className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
                        Please contact the clinic for help with this.
                    </p>
                )}

                {status === "stopped" && <p className="text-xs text-gray-500">Stopped</p>}

                {status === "failed" && (
                    <div className="w-full px-4 py-3.5 bg-gray-50 border border-gray-300 rounded-2xl flex flex-wrap items-center gap-x-4 gap-y-3">
                        <div className="flex-1 min-w-52">
                            <p className="text-sm font-semibold text-gray-900">
                                {text ? "The reply was cut off" : "I couldn't reply just now"}
                            </p>
                            <p className="mt-1 text-sm text-gray-600 leading-relaxed">
                                Please try again. In an emergency, call{" "}
                                <a href="tel:112" className="font-medium text-gray-900 underline">112</a>, or{" "}
                                <a href="tel:108" className="font-medium text-gray-900 underline">108</a> for an ambulance.
                            </p>
                        </div>
                        <button
                            type="button"
                            disabled={!canRetry}
                            onClick={() => onRetry(message)}
                            className="min-h-10 px-4 rounded-lg bg-white border border-gray-300 flex items-center gap-2 text-sm font-medium text-gray-800 hover:border-violet-400 hover:text-violet-700 disabled:opacity-50 disabled:pointer-events-none transition chat-focus"
                        >
                            <RetryIcon className="w-4 h-4" />
                            Retry
                        </button>
                    </div>
                )}

                {status === "done" && (
                    <div className="chat-reveal flex items-center gap-3">
                        <CopyButton text={text.trimEnd()} />
                        <time className="text-xs text-gray-500">{formatTime(message.sentAt)}</time>
                    </div>
                )}
            </div>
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
            className="min-h-8 px-2 -ml-2 rounded-lg flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:bg-violet-50 hover:text-violet-700 transition chat-focus"
        >
            {copied ? <CheckIcon className="w-3.5 h-3.5" /> : <CopyIcon className="w-3.5 h-3.5" />}
            {copied ? "Copied" : "Copy"}
        </button>
    )
}

function Time({ date }: { date: Date }) {
    return <time className="chat-reveal mt-1.5 text-xs text-gray-500">{formatTime(date)}</time>
}

function formatTime(date: Date) {
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
}

export default MessageBubble
