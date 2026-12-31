import { useLayoutEffect, useRef, useState } from "react"
import type { FormEvent } from "react"
import { toast } from "sonner"
import { useExpertChat } from "../../hooks/useExpertChat"

type Props = {
    chatId: string
    side: "user" | "expert" 
    onChanged: () => void 
    onBack: () => void
    backLabel: string
    backClassName?: string
}

const focus =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine"

const timeFormat = new Intl.DateTimeFormat(undefined, {
    day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
})

// Same soft background as the AI chat page
const glassBackground = {
    backgroundImage: [
        "radial-gradient(45rem 38rem at 90% 5%, #c9e6d5, transparent)",
        "radial-gradient(42rem 38rem at 15% 55%, #d3e6e3, transparent)",
        "radial-gradient(40rem 26rem at 65% 90%, #e2efd6, transparent)",
    ].join(", "),
}

function ExpertChat({ chatId, side, onChanged, onBack, backLabel, backClassName = "" }: Props) {
    const { chat, messages, loadFailed, send, close } = useExpertChat(chatId, onChanged)
    const [draft, setDraft] = useState("")
    const [isSending, setIsSending] = useState(false)
    const [isClosing, setIsClosing] = useState(false)

    const confirmRef = useRef<HTMLDialogElement>(null)
    const listRef = useRef<HTMLDivElement>(null)
    const followRef = useRef(true) 

    useLayoutEffect(() => {
        const list = listRef.current
        if (list && followRef.current) list.scrollTop = list.scrollHeight
    }, [messages])

    const handleSend = async (event?: FormEvent) => {
        event?.preventDefault()
        const content = draft.trim()
        if (!content || isSending) return

        setIsSending(true)
        followRef.current = true
        try {
            await send(content)
            setDraft("")
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Couldn't send your message")
        } finally {
            setIsSending(false)
        }
    }

    const handleClose = async () => {
        confirmRef.current?.close()
        setIsClosing(true)
        try {
            await close()
            if (side === "expert" && messages.some(message => message.role === "expert")) {
                toast.success("Chat closed. If the answer can help others, a draft will appear in FAQs.")
            }
        } catch {
            toast.error("Couldn't close this chat. Please try again.")
        } finally {
            setIsClosing(false)
        }
    }

    const otherName = side === "user" ? chat?.expert_name : chat?.user_name
    const isClosed = chat?.status === "CLOSED"

    const lastRole = messages.at(-1)?.role
    const state = isClosed
        ? { label: "Closed", colours: "bg-[#d3e0ec] text-[#35546d]" }
        : lastRole === "expert"
            ? { label: side === "user" ? "Replied" : "You replied", colours: "bg-[#c0dfcc] text-[#1f5a4b]" }
            : lastRole === "user"
                ? { label: side === "user" ? "Waiting for reply" : "Waiting for you", colours: "bg-[#fbefc2] text-[#665010]" }
                : null

    return (
        <section aria-label="Expert chat" style={glassBackground} className="h-full min-h-0 flex flex-col bg-wall text-ink">

            <header className="shrink-0 min-h-18 px-4 md:px-8 py-3 border-b border-line bg-white/50 flex items-center gap-3">
                <button
                    type="button"
                    onClick={onBack}
                    className={`shrink-0 -ml-2 w-11 h-11 inline-flex items-center justify-center rounded-lg cursor-pointer hover:bg-shade ${focus} ${backClassName}`}
                >
                    <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M19 12H5M11 6l-6 6 6 6" />
                    </svg>
                    <span className="sr-only">{backLabel}</span>
                </button>

                <span
                    aria-hidden="true"
                    className="max-sm:hidden shrink-0 w-11 h-11 rounded-full bg-[#c3dbca] flex items-center justify-center text-lg font-semibold uppercase"
                >
                    {(otherName ?? "E").charAt(0)}
                </span>

                <div className="min-w-0 flex-1">
                    <h2 className="truncate text-lg font-bold leading-tight">
                        {otherName ?? "Expert chat"}
                    </h2>
                    {chat && (
                        <p className="text-sm text-muted">
                            {side === "user" ? "Expert" : "Visitor"}
                            {state && <span className="sm:hidden">, {state.label.toLowerCase()}</span>}
                        </p>
                    )}
                </div>

                {state && (
                    <span className={`max-sm:hidden shrink-0 rounded-full px-3 py-1 text-sm font-medium ${state.colours}`}>
                        {state.label}
                    </span>
                )}

                {chat && !isClosed && (
                    <button
                        type="button"
                        onClick={() => confirmRef.current?.showModal()}
                        disabled={isClosing}
                        className={`shrink-0 min-h-11 px-3 rounded-lg text-sm font-semibold text-muted cursor-pointer hover:bg-shade hover:text-ink disabled:opacity-60 ${focus}`}
                    >
                        {isClosing ? "Closing..." : "Close chat"}
                    </button>
                )}
            </header>

            <div
                ref={listRef}
                role="log"
                aria-label="Messages"
                tabIndex={0}
                onScroll={event => {
                    const { scrollHeight, scrollTop, clientHeight } = event.currentTarget
                    followRef.current = scrollHeight - scrollTop - clientHeight < 80
                }}
                // relative keeps the hidden screen-reader labels inside, or they stretch the page
                className={`relative flex-1 min-h-0 overflow-y-auto overscroll-contain ${focus}`}
            >
                {!chat && (
                    <p className="max-w-5xl mx-auto px-4 sm:px-8 pt-8 text-muted">
                        {loadFailed ? "Couldn't open this chat." : "Loading..."}
                    </p>
                )}
                <ol className="max-w-5xl mx-auto px-4 sm:px-8 pt-8 flex flex-col gap-5">
                    {messages.map(message => {
                        const isMine = message.role === side
                        return (
                            <li
                                key={message.message_id}
                                className={`max-w-[min(85%,42rem)] ${isMine ? "self-end" : "self-start"}`}
                            >
                                <p className={`px-5 py-3 rounded-2xl border w-fit text-[1.0625rem] leading-relaxed whitespace-pre-wrap wrap-anywhere ${
                                    isMine
                                        ? "ml-auto rounded-br-sm border-white/70 bg-[#78b898]/35"
                                        : "rounded-bl-sm border-white/85 bg-white/50 shadow-[0_8px_30px_rgb(22_63_55/0.07)]"
                                }`}>
                                    <span className="sr-only">{isMine ? "You" : otherName}: </span>
                                    {message.content}
                                </p>
                                <time
                                    dateTime={message.created_at}
                                    className={`mt-1 block text-xs text-muted ${isMine ? "text-right" : ""}`}
                                >
                                    {timeFormat.format(new Date(message.created_at))}
                                </time>
                            </li>
                        )
                    })}
                </ol>
                {chat && !isClosed && side === "user" && messages.at(-1)?.role === "user" && (
                    <p className="max-w-5xl mx-auto px-4 sm:px-8 mt-6 text-sm text-muted">
                        Waiting for {chat.expert_name} to reply. You can leave this page and come back later.
                    </p>
                )}
                {/* Room for the message box, which overlaps the end of the list */}
                <div className="h-20" />
            </div>

            {isClosed && (
                <p className="shrink-0 px-4 sm:px-8 py-6 bg-pine text-white text-center">
                    {chat.closed_by === side ? "You" : otherName} closed this chat. No more messages can be sent.
                </p>
            )}

            {chat && !isClosed && (
                <form onSubmit={handleSend} className="relative shrink-0 bg-pine text-white">
                    <div className="max-w-5xl mx-auto px-4 sm:px-8 pb-6 sm:pb-8">
                        {/* Sits on the edge between the pale and the green area, like the AI chat */}
                        <div className="-mt-8 p-2 flex items-end gap-2 rounded-md border-2 border-pine bg-white text-ink focus-within:shadow-[0_0_0_3px_var(--color-line)]">
                        <textarea
                            rows={1}
                            maxLength={2000}
                            value={draft}
                            readOnly={isSending}
                            onChange={event => setDraft(event.target.value)}
                            onKeyDown={event => {
                                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                                    event.preventDefault()
                                    void handleSend()
                                }
                            }}
                            aria-label={`Message to ${otherName}`}
                            placeholder="Write a message"
                            className="flex-1 min-w-0 min-h-11 max-h-40 field-sizing-content resize-none px-3 py-2 text-lg leading-snug placeholder:text-muted outline-none"
                        />
                        <button
                            type="submit"
                            disabled={!draft.trim() || isSending}
                            className={`min-h-11 px-6 rounded bg-pine text-white font-semibold cursor-pointer hover:bg-pine-deep disabled:bg-shade disabled:text-muted disabled:cursor-default ${focus}`}
                        >
                            Send
                        </button>
                        </div>
                        {side === "user" && (
                            <p className="mt-4 text-[0.8125rem] leading-relaxed text-mist">
                                In an emergency, don't wait for a reply. Call{" "}
                                <a href="tel:112" className="font-semibold text-white underline underline-offset-2 chat-focus-light">112</a>, or{" "}
                                <a href="tel:108" className="font-semibold text-white underline underline-offset-2 chat-focus-light">108</a> for an ambulance.
                            </p>
                        )}
                    </div>
                </form>
            )}

            <dialog
                ref={confirmRef}
                aria-labelledby="close-chat-title"
                className="m-auto w-[calc(100%-2rem)] max-w-sm p-6 rounded-lg bg-white text-ink backdrop:bg-pine-deep/60"
            >
                <h2 id="close-chat-title" className="text-lg font-bold">Close this chat?</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                    Neither of you can send messages after this, and it can't be opened again. You can still read it.
                </p>
                <div className="mt-6 flex justify-end gap-3">
                    <button type="button" onClick={() => confirmRef.current?.close()} className={`min-h-11 px-4 rounded border border-line-strong text-sm font-semibold cursor-pointer hover:bg-shade ${focus}`}>
                        Keep it open
                    </button>
                    <button type="button" onClick={handleClose} className={`min-h-11 px-4 rounded bg-alert text-white text-sm font-semibold cursor-pointer hover:brightness-90 ${focus}`}>
                        Close chat
                    </button>
                </div>
            </dialog>

        </section>
    )
}

export default ExpertChat