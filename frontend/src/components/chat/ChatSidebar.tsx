// Save as: src/components/chat/ChatSidebar.tsx
import { Link } from "react-router-dom"
import type { Conversation } from "../../types/chat"
import type { ExpertChatSummary } from "../../types/expertChat"
import AccountMenu from "../account/AccountMenu"
import Logo from "../brand/Logo"
import { PlusIcon, TrashIcon } from "./icons"

type Props = {
    conversations: Conversation[]
    loadFailed: boolean
    openId: string | null
    expertChats: ExpertChatSummary[]
    openExpertId: string | null
    onNewChat: () => void
    onOpen: (chat: Conversation) => void
    onDelete: (chat: Conversation) => void
    onOpenExpert: (chatId: string) => void
}

function expertChatStatus(chat: ExpertChatSummary) {
    if (chat.status === "CLOSED") return "Closed"
    return chat.last_role === "expert" ? "Expert replied" : "Waiting for expert"
}

/** Contents of the side panel. Used beside the chat on desktop and in the slide-in menu on phones. */
function ChatSidebar({
    conversations, loadFailed, openId, expertChats, openExpertId,
    onNewChat, onOpen, onDelete, onOpenExpert,
}: Props) {
    return (
        <div className="h-full flex flex-col bg-shade pl-4 pb-3">

            <div className="h-16 shrink-0 flex items-center px-3">
                <Link to="/" className="inline-flex rounded chat-focus">
                    <Logo />
                </Link>
            </div>

            <button
                type="button"
                onClick={onNewChat}
                className="mt-3 mr-4 min-h-11 px-3 flex items-center gap-2.5 rounded border border-line-strong font-semibold cursor-pointer hover:bg-wall chat-focus"
            >
                <PlusIcon className="w-4 h-4" />
                New chat
            </button>

            {/* The open chat is a folder tab, joined to the page on its right */}
            <nav aria-label="Your chats" className="flex-1 min-h-0 mt-5 mb-3 overflow-y-auto">
                {expertChats.length > 0 && (
                    <>
                        <h2 className="px-3 pb-2 text-sm font-semibold text-muted">Expert chats</h2>
                        <ul className="flex flex-col gap-0.5 mb-6">
                            {expertChats.map(chat => {
                                const isOpen = chat.conversation_id === openExpertId
                                return (
                                    <li key={chat.conversation_id}>
                                        <button
                                            type="button"
                                            onClick={() => onOpenExpert(chat.conversation_id)}
                                            aria-current={isOpen ? "true" : undefined}
                                            title={chat.title}
                                            className={`w-full pl-3 pr-2 py-2 rounded-l text-left text-[0.9375rem] cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-pine ${isOpen ? "bg-wall font-semibold" : "hover:bg-line/60"}`}
                                        >
                                            <span className="block truncate">{chat.title}</span>
                                            <span className="block mt-0.5 text-sm font-normal text-muted">{expertChatStatus(chat)}</span>
                                        </button>
                                    </li>
                                )
                            })}
                        </ul>
                        <h2 className="px-3 pb-2 text-sm font-semibold text-muted">AI chats</h2>
                    </>
                )}
                {loadFailed && (
                    <p className="px-3 py-2 text-muted">Couldn't load your chats.</p>
                )}
                <ul className="flex flex-col gap-0.5">
                    {conversations.map(chat => {
                        const isOpen = chat.conversation_id === openId
                        return (
                            <li
                                key={chat.conversation_id}
                                className={`chat-row flex items-center rounded-l ${isOpen ? "bg-wall font-semibold" : "hover:bg-line/60"}`}
                            >
                                <button
                                    type="button"
                                    onClick={() => onOpen(chat)}
                                    aria-current={isOpen ? "true" : undefined}
                                    title={chat.title}
                                    className="min-w-0 flex-1 min-h-11 truncate pl-3 rounded text-left text-[0.9375rem] cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-pine"
                                >
                                    {chat.title}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onDelete(chat)}
                                    aria-label={`Delete chat: ${chat.title}`}
                                    title="Delete"
                                    className="chat-reveal w-11 h-11 shrink-0 rounded flex items-center justify-center text-muted cursor-pointer hover:text-alert focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-pine"
                                >
                                    <TrashIcon className="w-4 h-4" />
                                </button>
                            </li>
                        )
                    })}
                </ul>
            </nav>

            <div className="mr-4 pt-3 border-t border-line-strong/50">
                <AccountMenu place="sidebar" />
            </div>

        </div>
    )
}

export default ChatSidebar