// Save as: src/components/chat/ExpertChat.tsx
import { useLayoutEffect, useRef, useState } from "react"
import type { FormEvent } from "react"
import { toast } from "sonner"
import { useExpertChat } from "../../hooks/useExpertChat"

type Props = {
    chatId: string
    side: "user" | "expert" // which of the two people is looking at it
    onChanged: () => void // runs after a message is sent or the chat is closed
    onBack: () => void
    backLabel: string
    backClassName?: string
}

const focus =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine"

const timeFormat = new Intl.DateTimeFormat(undefined, {
    day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
})

/** A chat between a user and an expert. Both sides use it. Give it key={chatId}. */
function ExpertChat({ chatId, side, onChanged, onBack, backLabel, backClassName = "" }: Props) {
    const { chat, messages, loadFailed, send, close } = useExpertChat(chatId, onChanged)
    const [draft, setDraft] = useState("")
    const [isSending, setIsSending] = useState(false)
    const [isClosing, setIsClosing] = useState(false)

    const confirmRef = useRef<HTMLDialogElement>(null)
    const listRef = useRef<HTMLDivElement>(null)
    const followRef = useRef(true) // false while the person is reading older messages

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
            // the text stays in the box, so nothing is lost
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
        } catch {
            toast.error("Couldn't close this chat. Please try again.")
        } finally {
            setIsClosing(false)
        }
    }

    const otherName = side === "user" ? chat?.expert_name : chat?.user_name
    const isClosed = chat?.status === "CLOSED"

    return (
        <section aria-label="Expert chat" className="h-full min-h-0 flex flex-col bg-wall text-ink">

            <header className="shrink-0 px-5 md:px-8 py-4 border-b border-line flex items-center justify-between gap-4">
                <div className="min-w-0">
                    <button
                        type="button"
                        onClick={onBack}
                        className={`mb-1 text-sm underline underline-offset-4 cursor-pointer ${focus} ${backClassName}`}
                    >
                        {backLabel}
                    </button>
                    <h2 className="truncate text-xl font-bold">
                        {otherName ?? "Expert chat"}
                    </h2>
                    {chat && (
                        <p className="text-sm text-muted">
                            {isClosed ? "Closed" : side === "user" ? "Expert" : "Visitor"}
                        </p>
                    )}
                </div>
                {chat && !isClosed && (
                    <button
                        type="button"
                        onClick={() => confirmRef.current?.showModal()}
                        disabled={isClosing}
                        className={`shrink-0 min-h-11 px-4 rounded border border-line-strong text-sm font-semibold cursor-pointer hover:bg-shade disabled:opacity-60 ${focus}`}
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
                className={`flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 md:px-8 py-6 ${focus}`}
            >
                {!chat && (
                    <p className="text-muted">
                        {loadFailed ? "Couldn't open this chat." : "Loading..."}
                    </p>
                )}
                <ol className="max-w-3xl mx-auto flex flex-col gap-4">
                    {messages.map(message => {
                        const isMine = message.role === side
                        return (
                            <li
                                key={message.message_id}
                                className={`max-w-[85%] ${isMine ? "self-end" : "self-start"}`}
                            >
                                <p className={`px-4 py-3 rounded-lg whitespace-pre-wrap wrap-anywhere leading-relaxed ${
                                    isMine ? "bg-pine text-white rounded-br-none" : "bg-shade rounded-bl-none"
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
                    <p className="max-w-3xl mx-auto mt-6 text-sm text-muted">
                        Waiting for {chat.expert_name} to reply. You can leave this page and come back later.
                    </p>
                )}
            </div>

            {isClosed && (
                <p className="shrink-0 px-5 md:px-8 py-5 border-t border-line bg-shade text-center">
                    {chat.closed_by === side ? "You" : otherName} closed this chat. No more messages can be sent.
                </p>
            )}

            {chat && !isClosed && (
                <form onSubmit={handleSend} className="shrink-0 px-5 md:px-8 py-4 border-t border-line">
                    <div className="max-w-3xl mx-auto flex items-end gap-3">
                        <textarea
                            rows={2}
                            maxLength={2000}
                            value={draft}
                            readOnly={isSending}
                            onChange={event => setDraft(event.target.value)}
                            onKeyDown={event => {
                                // Enter sends, Shift+Enter adds a new line
                                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                                    event.preventDefault()
                                    void handleSend()
                                }
                            }}
                            aria-label={`Message to ${otherName}`}
                            placeholder="Write a message"
                            className={`flex-1 min-w-0 resize-none px-4 py-2.5 rounded border border-line-strong bg-white placeholder:text-muted ${focus}`}
                        />
                        <button
                            type="submit"
                            disabled={!draft.trim() || isSending}
                            className={`min-h-12 px-6 rounded bg-pine text-white font-semibold cursor-pointer hover:bg-pine-deep disabled:bg-shade disabled:text-muted disabled:cursor-default ${focus}`}
                        >
                            Send
                        </button>
                    </div>
                    {side === "user" && (
                        <p className="max-w-3xl mx-auto mt-2 text-xs text-muted">
                            In an emergency, don't wait for a reply. Call 112, or 108 for an ambulance.
                        </p>
                    )}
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