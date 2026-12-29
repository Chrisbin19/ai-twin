import { Link } from "react-router-dom"
import { MOCK_CHAT } from "../../services/chat"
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

// Same colours as the expert pages
function expertChatStatus(chat: ExpertChatSummary) {
    if (chat.status === "CLOSED") return { label: "Closed", colours: "bg-[#d3e0ec] text-[#35546d]" }
    if (chat.last_role === "expert") return { label: "Replied", colours: "bg-[#c0dfcc] text-[#1f5a4b]" }
    return { label: "Waiting", colours: "bg-[#fbefc2] text-[#665010]" }
}

const rowFocus =
    "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-pine"

const rowColour = (isOpen: boolean) =>
    isOpen ? "bg-wall font-semibold" : "hover:bg-line/60"

/** Contents of the side panel. Used beside the chat on desktop and in the slide-in menu on phones. */
function ChatSidebar({
    conversations, loadFailed, openId, expertChats, openExpertId,
    onNewChat, onOpen, onDelete, onOpenExpert,
}: Props) {
    return (
        <div className="h-full flex flex-col bg-shade px-3 pb-3">

            <div className="h-16 shrink-0 flex items-center px-3">
                <Link to="/" className="inline-flex rounded chat-focus">
                    <Logo />
                </Link>
            </div>

            <button
                type="button"
                onClick={onNewChat}
                className="mt-2 shrink-0 min-h-11 px-3 flex items-center gap-3 rounded-lg bg-[#c3dbca] font-semibold cursor-pointer hover:bg-[#b5d1be] chat-focus"
            >
                <PlusIcon className="w-5 h-5" />
                New chat
            </button>

            <Link
                to="/"
                className="mt-1 shrink-0 min-h-11 px-3 flex items-center gap-3 rounded-lg hover:bg-line/60 chat-focus"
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
                    <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />
                </svg>
                Home
            </Link>

            {MOCK_CHAT && (
                <span className="mt-3 mx-3 shrink-0 self-start px-2 py-0.5 bg-marker text-sm font-semibold whitespace-nowrap">
                    Sample replies
                </span>
            )}

            <nav aria-label="Your chats" className="flex-1 min-h-0 mt-5 mb-3 overflow-y-auto">
                {expertChats.length > 0 && (
                    <section className="mb-6">
                        <h2 className="px-3 pb-1.5 text-sm font-semibold text-muted">Asked an expert</h2>
                        <ul className="flex flex-col gap-0.5">
                            {expertChats.map(chat => {
                                const isOpen = chat.conversation_id === openExpertId
                                const { label, colours } = expertChatStatus(chat)
                                return (
                                    <li key={chat.conversation_id}>
                                        <button
                                            type="button"
                                            onClick={() => onOpenExpert(chat.conversation_id)}
                                            aria-current={isOpen ? "true" : undefined}
                                            title={chat.title}
                                            className={`w-full min-h-11 pl-3 pr-2 flex items-center gap-2 rounded-lg text-left text-[0.9375rem] cursor-pointer ${rowFocus} ${rowColour(isOpen)}`}
                                        >
                                            <span className="min-w-0 flex-1 truncate">{chat.title}</span>
                                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${colours}`}>
                                                {label}
                                            </span>
                                        </button>
                                    </li>
                                )
                            })}
                        </ul>
                    </section>
                )}

                {(conversations.length > 0 || loadFailed) && (
                    <h2 className="px-3 pb-1.5 text-sm font-semibold text-muted">AI chats</h2>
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
                                className={`chat-row flex items-center rounded-lg ${rowColour(isOpen)}`}
                            >
                                <button
                                    type="button"
                                    onClick={() => onOpen(chat)}
                                    aria-current={isOpen ? "true" : undefined}
                                    title={chat.title}
                                    className={`min-w-0 flex-1 min-h-11 truncate pl-3 rounded-lg text-left text-[0.9375rem] cursor-pointer ${rowFocus}`}
                                >
                                    {chat.title}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onDelete(chat)}
                                    aria-label={`Delete chat: ${chat.title}`}
                                    title="Delete"
                                    className={`chat-reveal w-11 h-11 shrink-0 rounded-lg flex items-center justify-center text-muted cursor-pointer hover:text-alert ${rowFocus}`}
                                >
                                    <TrashIcon className="w-4 h-4" />
                                </button>
                            </li>
                        )
                    })}
                </ul>
            </nav>

            <div className="pt-3 border-t border-line-strong/50">
                <AccountMenu place="sidebar" />
            </div>

        </div>
    )
}

export default ChatSidebar