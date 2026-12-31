// Save as: src/app/chat/page.tsx
import { useEffect, useRef, useState } from "react"
import { useLocation, useNavigate, useSearchParams } from "react-router-dom"
import { toast } from "sonner"
import "@fontsource-variable/schibsted-grotesk"
import ChatHeader from "../../components/chat/ChatHeader"
import ChatInput from "../../components/chat/ChatInput"
import ChatSidebar from "../../components/chat/ChatSidebar"
import ExpertChat from "../../components/chat/ExpertChat"
import MessageList from "../../components/chat/MessageList"
import WelcomeScreen from "../../components/chat/WelcomeScreen"
import { ExpertChatContext } from "../../components/chat/expertChatContext"
import { ArrowDownIcon, CloseIcon } from "../../components/chat/icons"
import { useChat } from "../../hooks/useChat"
import { useConversations } from "../../hooks/useConversations"
import { useExpertChats } from "../../hooks/useExpertChats"
import { useStickToBottom } from "../../hooks/useStickToBottom"
import { askExpert } from "../../services/expertChats"
import type { Conversation } from "../../types/chat"

// Soft colour behind the see-through message bubbles
const glassBackground = {
    backgroundImage: [
        "radial-gradient(45rem 38rem at 90% 5%, #c9e6d5, transparent)",
        "radial-gradient(42rem 38rem at 15% 55%, #d3e6e3, transparent)",
        "radial-gradient(40rem 26rem at 65% 90%, #e2efd6, transparent)",
    ].join(", "),
}

function ChatPage() {
    const { conversations, loadFailed, refresh, remove } = useConversations()
    const {
        messages, conversationId, isReplying, isOpening,
        send, stop, retry, reset, open, linkExpertChat,
    } = useChat(refresh)
    const { chats: expertChats, refresh: refreshExpertChats } = useExpertChats()
    const hasMessages = messages.length > 0
    const { scrollRef, contentRef, isAtBottom, scrollToBottom } = useStickToBottom(hasMessages)

    // the open expert chat is kept in the address, so a refresh keeps it open
    const [params, setParams] = useSearchParams()
    const expertChatId = params.get("expert")

    const inputRef = useRef<HTMLTextAreaElement>(null)
    const menuRef = useRef<HTMLDialogElement>(null)
    const confirmRef = useRef<HTMLDialogElement>(null)
    const [chatToDelete, setChatToDelete] = useState<Conversation | null>(null)

    const ask = (question: string) => {
        send(question)
        scrollToBottom()
    }

    // a question typed on the home page is asked once, then forgotten
    const navigate = useNavigate()
    const startQuestion: string | undefined = useLocation().state?.question
    useEffect(() => {
        if (!startQuestion) return
        const timer = setTimeout(() => {
            navigate("/chat", { replace: true, state: null })
            ask(startQuestion)
        }, 0)
        return () => clearTimeout(timer)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [startQuestion])

    const openExpertChat = (chatId: string) => {
        menuRef.current?.close()
        setParams({ expert: chatId })
    }

    const leaveExpertChat = () => {
        if (expertChatId) setParams({})
    }

    const askAnExpert = async (replyId: string, messageId: number) => {
        const chatId = await askExpert(messageId)
        linkExpertChat(replyId, chatId)
        void refreshExpertChats()
        openExpertChat(chatId)
    }

    const newChat = () => {
        menuRef.current?.close()
        leaveExpertChat()
        reset()
        inputRef.current?.focus()
    }

    const openChat = async (chat: Conversation) => {
        menuRef.current?.close()
        leaveExpertChat()
        if (chat.conversation_id === conversationId) return
        try {
            await open(chat.conversation_id)
            scrollToBottom()
        } catch {
            toast.error("Couldn't open this chat. Please try again.")
        }
    }

    const askToDelete = (chat: Conversation) => {
        setChatToDelete(chat)
        confirmRef.current?.showModal()
    }

    const confirmDelete = async () => {
        confirmRef.current?.close()
        if (!chatToDelete) return
        try {
            await remove(chatToDelete.conversation_id)
            if (chatToDelete.conversation_id === conversationId) reset()
        } catch {
            toast.error("Couldn't delete this chat. Please try again.")
        }
    }

    const sidebar = (
        <ChatSidebar
            conversations={conversations}
            loadFailed={loadFailed}
            openId={expertChatId ? null : conversationId}
            expertChats={expertChats}
            openExpertId={expertChatId}
            onNewChat={newChat}
            onOpen={openChat}
            onDelete={askToDelete}
            onOpenExpert={openExpertChat}
        />
    )

    return (
        <div className="chat-page h-dvh flex overflow-hidden bg-wall text-ink font-['Schibsted_Grotesk_Variable',sans-serif]">

            <aside className="hidden lg:block w-72 shrink-0">
                {sidebar}
            </aside>

            {expertChatId && (
                <main className="flex-1 min-w-0">
                    <ExpertChat
                        key={expertChatId}
                        chatId={expertChatId}
                        side="user"
                        onChanged={refreshExpertChats}
                        onBack={leaveExpertChat}
                        backLabel="Back to AI chat"
                        backClassName="lg:hidden" // small screens have no sidebar to go back with
                    />
                </main>
            )}

            <main hidden={!!expertChatId} style={glassBackground} className="@container flex-1 min-w-0 flex flex-col [&[hidden]]:hidden">
                <ChatHeader onOpenMenu={() => menuRef.current?.showModal()} onNewChat={newChat} />

                {/* relative keeps the hidden screen-reader labels inside, or they stretch the page */}
                <div ref={scrollRef} className="relative flex-1 min-h-0 overflow-y-auto overscroll-contain">
                    <div ref={contentRef} className={hasMessages ? "" : "min-h-full flex flex-col justify-center"}>
                        {hasMessages
                            ? (
                                <ExpertChatContext.Provider value={{ ask: askAnExpert, open: openExpertChat }}>
                                    <MessageList messages={messages} canRetry={!isReplying} onRetry={retry} />
                                </ExpertChatContext.Provider>
                            )
                            : <WelcomeScreen />}
                    </div>
                </div>

                <div className="relative bg-pine text-white">
                    {!isAtBottom && (
                        <button
                            type="button"
                            onClick={scrollToBottom}
                            className="absolute -top-20 left-1/2 -translate-x-1/2 min-h-10 px-4 rounded bg-pine text-white text-sm font-semibold flex items-center gap-2 cursor-pointer hover:bg-pine-deep chat-focus"
                        >
                            <ArrowDownIcon className="w-4 h-4" />
                            Jump to latest
                        </button>
                    )}
                    <div className="max-w-5xl mx-auto px-4 sm:px-8 pb-6 sm:pb-10">
                        <ChatInput inputRef={inputRef} isReplying={isReplying} isOpening={isOpening} onSend={ask} onStop={stop} />
                        <p className="mt-4 sm:mt-5 text-[0.8125rem] leading-relaxed text-mist">
                            Answers are written by AI and aren't medical advice. In an emergency call{" "}
                            <a href="tel:112" className="font-semibold text-white underline underline-offset-2 chat-focus-light">112</a>, or{" "}
                            <a href="tel:108" className="font-semibold text-white underline underline-offset-2 chat-focus-light">108</a> for an ambulance.
                        </p>
                    </div>
                </div>
            </main>

            {/* Phone menu. A native dialog keeps keyboard focus inside and closes on Escape. */}
            <dialog
                ref={menuRef}
                aria-label="Menu"
                onClick={event => event.target === event.currentTarget && event.currentTarget.close()}
                className="chat-menu w-[280px] h-dvh max-h-none text-ink backdrop:bg-pine-deep/60"
            >
                {sidebar}
                <button
                    type="button"
                    onClick={() => menuRef.current?.close()}
                    aria-label="Close menu"
                    className="absolute top-2.5 right-3 w-11 h-11 rounded flex items-center justify-center cursor-pointer hover:bg-line chat-focus"
                >
                    <CloseIcon />
                </button>
            </dialog>

            <dialog
                ref={confirmRef}
                aria-labelledby="delete-chat-title"
                className="m-auto w-[calc(100%-2rem)] max-w-sm p-6 rounded-md bg-white text-ink backdrop:bg-pine-deep/60"
            >
                <h2 id="delete-chat-title" className="text-xl font-bold tracking-[-0.02em]">Delete this chat?</h2>
                <p className="mt-2 text-muted leading-relaxed wrap-anywhere">
                    "{chatToDelete?.title}" will be deleted and can't be brought back.
                </p>
                <div className="mt-6 flex justify-end gap-3">
                    <button type="button" onClick={() => confirmRef.current?.close()} className="min-h-11 px-5 font-semibold border border-line-strong rounded cursor-pointer hover:bg-wall chat-focus">
                        Keep chat
                    </button>
                    <button type="button" onClick={confirmDelete} className="min-h-11 px-5 font-semibold text-white bg-alert rounded cursor-pointer hover:brightness-90 chat-focus">
                        Delete chat
                    </button>
                </div>
            </dialog>

        </div>
    )
}

export default ChatPage