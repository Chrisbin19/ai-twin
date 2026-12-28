import { useRef, useState } from "react"
import { toast } from "sonner"
import ChatHeader from "../../components/chat/ChatHeader"
import ChatInput from "../../components/chat/ChatInput"
import ChatSidebar from "../../components/chat/ChatSidebar"
import MessageList from "../../components/chat/MessageList"
import WelcomeScreen from "../../components/chat/WelcomeScreen"
import { ArrowDownIcon, CloseIcon } from "../../components/chat/icons"
import { useChat } from "../../hooks/useChat"
import { useConversations } from "../../hooks/useConversations"
import { useStickToBottom } from "../../hooks/useStickToBottom"
import type { Conversation } from "../../types/chat"

function ChatPage() {
    const { conversations, loadFailed, refresh, remove } = useConversations()
    const { messages, conversationId, isReplying, isOpening, send, stop, retry, reset, open } = useChat(refresh)
    const hasMessages = messages.length > 0
    const { scrollRef, contentRef, isAtBottom, scrollToBottom } = useStickToBottom(hasMessages)

    const inputRef = useRef<HTMLTextAreaElement>(null)
    const menuRef = useRef<HTMLDialogElement>(null)
    const confirmRef = useRef<HTMLDialogElement>(null)
    const [chatToDelete, setChatToDelete] = useState<Conversation | null>(null)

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
        reset()
        inputRef.current?.focus()
    }

    const openChat = async (chat: Conversation) => {
        menuRef.current?.close()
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
            openId={conversationId}
            onNewChat={newChat}
            onOpen={openChat}
            onDelete={askToDelete}
        />
    )

    return (
        <div className="chat-page h-dvh flex overflow-hidden bg-linear-to-b from-violet-50 to-white">

            <aside className="hidden lg:block w-[260px] shrink-0">
                {sidebar}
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
                    <ChatInput inputRef={inputRef} isReplying={isReplying} isOpening={isOpening} onSend={ask} onStop={stop} />
                </div>
            </main>

            {/* Phone menu. A native dialog keeps keyboard focus inside and closes on Escape. */}
            <dialog
                ref={menuRef}
                aria-label="Menu"
                onClick={event => event.target === event.currentTarget && event.currentTarget.close()}
                className="chat-menu w-[280px] h-dvh max-h-none backdrop:bg-black/40"
            >
                {sidebar}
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
                aria-labelledby="delete-chat-title"
                className="m-auto w-[calc(100%-2rem)] max-w-sm p-6 rounded-2xl bg-white shadow-xl backdrop:bg-black/40"
            >
                <h2 id="delete-chat-title" className="text-lg font-semibold text-[#251447]">Delete this chat?</h2>
                <p className="mt-2 text-sm text-gray-600 leading-relaxed wrap-anywhere">
                    "{chatToDelete?.title}" will be deleted and can't be brought back.
                </p>
                <div className="mt-6 flex justify-end gap-3">
                    <button type="button" onClick={() => confirmRef.current?.close()} className="px-4 py-2.5 text-sm font-medium text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50 transition chat-focus">
                        Cancel
                    </button>
                    <button type="button" onClick={confirmDelete} className="px-4 py-2.5 text-sm font-medium text-white bg-red-700 hover:bg-red-800 rounded-lg transition chat-focus">
                        Delete
                    </button>
                </div>
            </dialog>

        </div>
    )
}

export default ChatPage
