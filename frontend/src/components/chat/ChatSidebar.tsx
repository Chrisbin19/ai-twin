// Save as: src/components/chat/ChatSidebar.tsx
import { Link } from "react-router-dom"
import { toast } from "sonner"
import { useAuth } from "../../auth/AuthContext"
import type { Conversation } from "../../types/chat"
import type { ExpertChatSummary } from "../../types/expertChat"
import { LogoutIcon, PlusIcon, TrashIcon } from "./icons"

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

/** Contents of the dark side panel. Used beside the chat on desktop and in the slide-in menu on phones. */
function ChatSidebar({
    conversations, loadFailed, openId, expertChats, openExpertId,
    onNewChat, onOpen, onDelete, onOpenExpert,
}: Props) {
    const { user, logout } = useAuth()

    const handleLogout = () => {
        logout().catch(() => toast.error("Couldn't log out. Please try again."))
    }

    return (
        <div className="h-full flex flex-col bg-[#20143e] text-white px-4 py-5">

            <Link to="/" className="flex items-center gap-3 px-2 mb-8 rounded-lg chat-focus-light">
                <span className="w-9 h-9 bg-violet-600 rounded-lg flex items-center justify-center text-xl font-bold" aria-hidden="true">
                    ✧
                </span>
                <span className="text-xl font-bold">AI Twin</span>
            </Link>

            <button
                type="button"
                onClick={onNewChat}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-[#49316f] text-sm font-medium hover:bg-[#30204f] transition chat-focus-light"
            >
                <PlusIcon className="w-4 h-4" />
                New chat
            </button>

            <nav aria-label="Your chats" className="flex-1 min-h-0 mt-5 mb-3 -mx-2 px-2 overflow-y-auto">
                {expertChats.length > 0 && (
                    <>
                        <h2 className="px-3 pb-2 text-sm font-semibold text-violet-200">Expert chats</h2>
                        <ul className="flex flex-col gap-1 mb-6">
                            {expertChats.map(chat => {
                                const isOpen = chat.conversation_id === openExpertId
                                return (
                                    <li key={chat.conversation_id}>
                                        <button
                                            type="button"
                                            onClick={() => onOpenExpert(chat.conversation_id)}
                                            aria-current={isOpen ? "true" : undefined}
                                            title={chat.title}
                                            className={`w-full px-3 py-2 rounded-lg text-left text-sm transition chat-focus-light ${isOpen ? "bg-[#3a2860]" : "hover:bg-[#30204f]"}`}
                                        >
                                            <span className="block truncate">{chat.title}</span>
                                            <span className="block mt-0.5 text-xs text-violet-200">{expertChatStatus(chat)}</span>
                                        </button>
                                    </li>
                                )
                            })}
                        </ul>
                        <h2 className="px-3 pb-2 text-sm font-semibold text-violet-200">AI chats</h2>
                    </>
                )}
                {loadFailed && (
                    <p className="px-3 py-2 text-sm text-violet-200">Couldn't load your chats.</p>
                )}
                <ul className="flex flex-col gap-1">
                    {conversations.map(chat => {
                        const isOpen = chat.conversation_id === openId
                        return (
                            <li
                                key={chat.conversation_id}
                                className={`flex items-center rounded-lg transition ${isOpen ? "bg-[#3a2860]" : "hover:bg-[#30204f]"}`}
                            >
                                <button
                                    type="button"
                                    onClick={() => onOpen(chat)}
                                    aria-current={isOpen ? "true" : undefined}
                                    title={chat.title}
                                    className="min-w-0 flex-1 truncate px-3 py-2.5 rounded-lg text-left text-sm chat-focus-light"
                                >
                                    {chat.title}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onDelete(chat)}
                                    aria-label={`Delete chat: ${chat.title}`}
                                    title="Delete"
                                    className="w-9 h-9 shrink-0 rounded-lg flex items-center justify-center text-violet-300 hover:text-white transition chat-focus-light"
                                >
                                    <TrashIcon className="w-4 h-4" />
                                </button>
                            </li>
                        )
                    })}
                </ul>
            </nav>

            {user && (
                <div className="mt-auto pt-4 border-t border-[#3a2860] flex items-center gap-3">
                    <span className="w-9 h-9 shrink-0 rounded-full bg-violet-200 text-violet-800 flex items-center justify-center text-sm font-semibold uppercase" aria-hidden="true">
                        {user.username[0]}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{user.username}</span>
                    <button
                        type="button"
                        onClick={handleLogout}
                        aria-label="Log out"
                        title="Log out"
                        className="w-10 h-10 shrink-0 rounded-lg flex items-center justify-center text-violet-200 hover:bg-[#30204f] hover:text-white transition chat-focus-light"
                    >
                        <LogoutIcon />
                    </button>
                </div>
            )}

        </div>
    )
}

export default ChatSidebar