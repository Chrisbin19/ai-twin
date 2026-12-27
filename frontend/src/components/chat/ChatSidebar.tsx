import { Link } from "react-router-dom"
import { toast } from "sonner"
import { useAuth } from "../../auth/AuthContext"
import { LogoutIcon, PlusIcon } from "./icons"

/** Contents of the dark side panel. Used beside the chat on desktop and in the slide-in menu on phones. */
function ChatSidebar({ onNewChat }: { onNewChat: () => void }) {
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
