import { MOCK_CHAT } from "../../services/chat"
import { MenuIcon, PlusIcon } from "./icons"

type Props = {
    onOpenMenu: () => void
    onNewChat: () => void
}

function ChatHeader({ onOpenMenu, onNewChat }: Props) {
    const phoneButton = "lg:hidden w-10 h-10 shrink-0 rounded-lg flex items-center justify-center text-gray-600 hover:bg-violet-50 transition chat-focus"

    return (
        <header className="sticky top-0 z-10 h-16 px-3 sm:px-6 flex items-center gap-3 bg-white/80 backdrop-blur-md border-b border-gray-200">

            <button type="button" onClick={onOpenMenu} aria-label="Open menu" className={phoneButton}>
                <MenuIcon />
            </button>

            <span className="w-9 h-9 shrink-0 bg-violet-600 rounded-xl flex items-center justify-center text-white text-lg" aria-hidden="true">
                ✧
            </span>
            <div className="min-w-0 flex-1">
                <h1 className="truncate text-[15px] font-semibold text-[#251447]">Clinic Assistant</h1>
                <p className="text-xs text-gray-500">AI assistant</p>
            </div>

            {MOCK_CHAT && (
                <span className="px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 text-xs font-medium whitespace-nowrap">
                    Sample
                </span>
            )}

            <button type="button" onClick={onNewChat} aria-label="New chat" className={phoneButton}>
                <PlusIcon />
            </button>

        </header>
    )
}

export default ChatHeader
