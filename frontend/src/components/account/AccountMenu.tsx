import { useEffect, useRef, useState } from "react"
import type { KeyboardEvent } from "react"
import { toast } from "sonner"
import { useAuth } from "../../auth/AuthContext"

type Props = {
    /** "header" opens down from the right. "sidebar" fills the width and opens up. */
    place: "header" | "sidebar"
}

/** The logged-in person's name. Opens to show their email and Log out. */
function AccountMenu({ place }: Props) {
    const { user, logout } = useAuth()
    const [isOpen, setIsOpen] = useState(false)
    const boxRef = useRef<HTMLDivElement>(null)
    const buttonRef = useRef<HTMLButtonElement>(null)

    useEffect(() => {
        if (!isOpen) return
        const closeOutside = (event: PointerEvent) => {
            if (!boxRef.current?.contains(event.target as Node)) setIsOpen(false)
        }
        document.addEventListener("pointerdown", closeOutside)
        return () => document.removeEventListener("pointerdown", closeOutside)
    }, [isOpen])

    if (!user) return null

    const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key !== "Escape" || !isOpen) return
        // close only this, not the phone menu it may be inside
        event.preventDefault()
        event.stopPropagation()
        setIsOpen(false)
        buttonRef.current?.focus()
    }

    const handleLogout = () => {
        logout().catch(() => toast.error("Couldn't log out. Please try again."))
    }

    const inHeader = place === "header"

    return (
        <div
            ref={boxRef}
            onKeyDown={handleKeyDown}
            onBlur={event => {
                if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setIsOpen(false)
            }}
            className={`relative min-w-0 ${inHeader ? "max-w-36 sm:max-w-56 -mr-3" : ""}`}
        >
            <button
                ref={buttonRef}
                type="button"
                aria-expanded={isOpen}
                onClick={() => setIsOpen(open => !open)}
                className={`w-full h-11 px-3 flex items-center gap-2.5 rounded font-semibold cursor-pointer chat-focus ${
                    inHeader
                        ? `hover:bg-shade ${isOpen ? "bg-shade" : ""}`
                        : `justify-between hover:bg-line/60 ${isOpen ? "bg-line/60" : ""}`
                }`}
            >
                <span className="sr-only">Account: </span>
                <span className="truncate">{user.username}</span>
                <svg
                    viewBox="0 0 12 12"
                    className={`size-3 shrink-0 text-muted ${isOpen === inHeader ? "rotate-180" : ""}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <path d="M2 4l4 4 4-4" />
                </svg>
            </button>

            {isOpen && (
                <div
                    className={`absolute z-20 bg-white border border-line-strong rounded-md overflow-hidden ${
                        inHeader ? "top-full right-0 mt-[11px] w-64" : "bottom-full inset-x-0 mb-2"
                    }`}
                >
                    <p className="px-4 py-3 text-sm leading-snug text-muted">
                        Logged in as
                        <span className="block text-ink wrap-anywhere">{user.email}</span>
                    </p>
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full min-h-11 px-4 border-t border-line text-left font-semibold cursor-pointer hover:bg-shade focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-pine"
                    >
                        Log out
                    </button>
                </div>
            )}
        </div>
    )
}

export default AccountMenu
