import { MenuIcon, PlusIcon } from "./icons"

type Props = {
    onOpenMenu: () => void
    onNewChat: () => void
}

function ChatHeader({ onOpenMenu, onNewChat }: Props) {
    const button = "w-11 h-11 shrink-0 rounded flex items-center justify-center cursor-pointer hover:bg-shade chat-focus"

    return (
        <header className="lg:hidden shrink-0 h-14 px-2 sm:px-5 flex items-center justify-between">
            <button type="button" onClick={onOpenMenu} aria-label="Open menu" className={button}>
                <MenuIcon />
            </button>
            <button type="button" onClick={onNewChat} aria-label="New chat" className={button}>
                <PlusIcon />
            </button>
        </header>
    )
}

export default ChatHeader