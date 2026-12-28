import { Link } from "react-router-dom"
import { MOCK_CHAT } from "../../services/chat"
import { MenuIcon, PlusIcon } from "./icons"

type Props = {
    onOpenMenu: () => void
    onNewChat: () => void
}

function ChatHeader({ onOpenMenu, onNewChat }: Props) {
    const phoneButton = "lg:hidden w-11 h-11 shrink-0 rounded flex items-center justify-center cursor-pointer hover:bg-shade chat-focus"

    return (
        <header className="shrink-0 border-b border-line">
            <div className="max-w-5xl mx-auto h-16 px-2 sm:px-5 lg:px-8 flex items-center gap-2">

                <button type="button" onClick={onOpenMenu} aria-label="Open menu" className={phoneButton}>
                    <MenuIcon />
                </button>

                <h1 className="min-w-0 flex-1 truncate font-bold">Clinic AI assistant</h1>

                {MOCK_CHAT && (
                    <span className="px-2 py-0.5 bg-marker text-sm font-semibold whitespace-nowrap">
                        Sample replies
                    </span>
                )}

                <Link to="/" className="nav-link max-lg:hidden ml-4 chat-focus">
                    <span>Home</span>
                </Link>

                <button type="button" onClick={onNewChat} aria-label="New chat" className={phoneButton}>
                    <PlusIcon />
                </button>

            </div>
        </header>
    )
}

export default ChatHeader
