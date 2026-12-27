import { useEffect, useRef, useState } from "react"
import { Link, useParams } from "react-router-dom"
import ChatHeader from "../../components/chat/ChatHeader"
import ChatInput from "../../components/chat/ChatInput"
import ChatSidebar from "../../components/chat/ChatSidebar"
import MessageList from "../../components/chat/MessageList"
import WelcomeScreen from "../../components/chat/WelcomeScreen"
import { ArrowDownIcon, CloseIcon } from "../../components/chat/icons"
import { useChat } from "../../hooks/useChat"
import { useStickToBottom } from "../../hooks/useStickToBottom"
import { chatExists } from "../../services/chat"

function ChatPage() {
    const { expertId = "" } = useParams()
    // the key starts a fresh chat when the address changes to another expert
    return <ChatLoader key={expertId} expertId={expertId} />
}

function ChatLoader({ expertId }: { expertId: string }) {
    const [state, setState] = useState<"loading" | "ready" | "missing" | "error">("loading")

    useEffect(() => {
        const controller = new AbortController()
        chatExists(expertId, controller.signal)
            .then(exists => setState(exists ? "ready" : "missing"))
            .catch(() => {
                if (!controller.signal.aborted) setState("error")
            })
        return () => controller.abort()
    }, [expertId])

    if (state === "loading") return <ChatSkeleton />
    if (state === "ready") return <Chat expertId={expertId} />

    return (
        <main className="min-h-dvh flex flex-col items-center justify-center px-6 text-center bg-linear-to-b from-violet-50 to-white">
            <h1 className="text-2xl font-bold text-[#251447]">
                {state === "missing" ? "This chat isn't available" : "The chat couldn't be loaded"}
            </h1>
            <p className="mt-3 max-w-sm text-[15px] text-gray-600 leading-relaxed">
                {state === "missing"
                    ? "The link may be wrong, or the assistant may have been removed."
                    : "Check your connection, then reload the page."}
            </p>
            <Link to="/" className="mt-6 px-5 py-2.5 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium rounded-lg transition chat-focus">
                Go to home
            </Link>
        </main>
    )
}

function Chat({ expertId }: { expertId: string }) {
    const { messages, isReplying, send, stop, retry, reset } = useChat(expertId)
    const hasMessages = messages.length > 0
    const { scrollRef, contentRef, isAtBottom, scrollToBottom } = useStickToBottom(hasMessages)

    const inputRef = useRef<HTMLTextAreaElement>(null)
    const menuRef = useRef<HTMLDialogElement>(null)
    const confirmRef = useRef<HTMLDialogElement>(null)

    const ask = (question: string) => {
        send(question)
        scrollToBottom()
    }

    const askFromCard = (question: string) => {
        ask(question)
        inputRef.current?.focus({ preventScroll: true })
    }

    const newChat = () => {
        menuRef.current?.close()
        if (hasMessages) confirmRef.current?.showModal()
        else inputRef.current?.focus()
    }

    const confirmNewChat = () => {
        confirmRef.current?.close()
        reset()
        inputRef.current?.focus()
    }

    return (
        <div className="chat-page h-dvh flex overflow-hidden bg-linear-to-b from-violet-50 to-white">

            <aside className="hidden lg:block w-[260px] shrink-0">
                <ChatSidebar onNewChat={newChat} />
            </aside>

            <main className="relative flex-1 min-w-0 flex flex-col">
                <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
                    <ChatHeader onOpenMenu={() => menuRef.current?.showModal()} onNewChat={newChat} />
                    <div ref={contentRef}>
                        {hasMessages
                            ? <MessageList messages={messages} canRetry={!isReplying} onRetry={retry} />
                            : <WelcomeScreen onAsk={askFromCard} />}
                    </div>
                </div>

                <div className="relative">
                    {!isAtBottom && (
                        <button
                            type="button"
                            onClick={scrollToBottom}
                            aria-label="Jump to latest"
                            title="Jump to latest"
                            className="absolute -top-12 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-white border border-gray-200 shadow-md flex items-center justify-center text-gray-700 hover:text-violet-700 transition chat-focus"
                        >
                            <ArrowDownIcon />
                        </button>
                    )}
                    <ChatInput inputRef={inputRef} isReplying={isReplying} onSend={ask} onStop={stop} />
                </div>
            </main>

            {/* Phone menu. A native dialog keeps keyboard focus inside and closes on Escape. */}
            <dialog
                ref={menuRef}
                aria-label="Menu"
                onClick={event => event.target === event.currentTarget && event.currentTarget.close()}
                className="chat-menu w-[280px] h-dvh max-h-none backdrop:bg-black/40"
            >
                <ChatSidebar onNewChat={newChat} />
                <button
                    type="button"
                    onClick={() => menuRef.current?.close()}
                    aria-label="Close menu"
                    className="absolute top-4 right-3 w-10 h-10 rounded-lg flex items-center justify-center text-violet-200 hover:bg-[#30204f] chat-focus-light"
                >
                    <CloseIcon />
                </button>
            </dialog>

            <dialog
                ref={confirmRef}
                aria-labelledby="new-chat-title"
                className="m-auto w-[calc(100%-2rem)] max-w-sm p-6 rounded-2xl bg-white shadow-xl backdrop:bg-black/40"
            >
                <h2 id="new-chat-title" className="text-lg font-semibold text-[#251447]">Start a new chat?</h2>
                <p className="mt-2 text-sm text-gray-600 leading-relaxed">
                    This conversation will be cleared and can't be brought back.
                </p>
                <div className="mt-6 flex justify-end gap-3">
                    <button type="button" onClick={() => confirmRef.current?.close()} className="px-4 py-2.5 text-sm font-medium text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50 transition chat-focus">
                        Keep chatting
                    </button>
                    <button type="button" onClick={confirmNewChat} className="px-4 py-2.5 text-sm font-medium text-white bg-violet-600 hover:bg-violet-700 rounded-lg transition chat-focus">
                        New chat
                    </button>
                </div>
            </dialog>

        </div>
    )
}

function ChatSkeleton() {
    return (
        <div role="status" className="chat-page h-dvh flex bg-linear-to-b from-violet-50 to-white">
            <span className="sr-only">Loading the chat</span>
            <div className="hidden lg:block w-[260px] shrink-0 bg-[#20143e]" />
            <div className="flex-1 flex flex-col">
                <div className="h-16 bg-white/80 border-b border-gray-200" />
                <div className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-16 flex flex-col items-center gap-5 animate-pulse">
                    <div className="w-16 h-16 rounded-2xl bg-violet-100" />
                    <div className="w-64 h-8 rounded-lg bg-violet-100" />
                    <div className="mt-6 w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {[1, 2, 3, 4].map(card => (
                            <div key={card} className="h-20 rounded-2xl bg-violet-100/70" />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ChatPage
