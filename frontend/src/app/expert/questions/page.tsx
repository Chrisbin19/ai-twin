// Save as: src/app/expert/questions/page.tsx
import { useEffect, useRef, useState } from "react"
import { useLocation, useSearchParams } from "react-router-dom"
import "@fontsource-variable/schibsted-grotesk"
import { useAuth } from "../../../auth/AuthContext"
import ExpertChat from "../../../components/chat/ExpertChat"
import { useExpertChats } from "../../../hooks/useExpertChats"
import type { ExpertChatSummary } from "../../../types/expertChat"
import Sidebar from "../sidebar/page"

const focus =
    "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-pine"

const dateFormat = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" })

type ChatState = "waiting" | "replied" | "closed"

const getState = (chat: ExpertChatSummary): ChatState => {
    if (chat.status !== "ACTIVE") return "closed"
    return chat.last_role === "expert" ? "replied" : "waiting"
}

// Same labels and colours as the dashboard
const states: Record<ChatState, { label: string; colours: string }> = {
    waiting: { label: "Waiting for you", colours: "bg-[#fbefc2] text-[#665010]" },
    replied: { label: "You replied", colours: "bg-[#d0e8d9] text-[#1f5a4b]" },
    closed: { label: "Closed", colours: "bg-[#dae6f0] text-[#35546d]" },
}

const order: ChatState[] = ["waiting", "replied", "closed"]

function VisitorQuestions() {
    const { user } = useAuth()
    const { chats, status, refresh } = useExpertChats()
    const [params, setParams] = useSearchParams()
    const openId = params.get("chat") // kept in the address, so a refresh keeps the chat open

    // On larger screens the list takes the sidebar's place until "Back to menu" is pressed.
    // Every navigation gets a new key, so clicking any link brings the list back.
    const { key: pageKey } = useLocation()
    const [menuKey, setMenuKey] = useState<string | null>(null)
    const showMenu = menuKey === pageKey

    // Questions that need a reply come first
    const sorted = order.flatMap(state => chats.filter(chat => getState(chat) === state))
    const firstId = sorted[0]?.conversation_id

    // On larger screens, open the last chat (or the first one) so the page is never empty.
    // Phones start on the list.
    const lastOpenId = useRef<string | null>(null)
    useEffect(() => {
        if (openId) {
            lastOpenId.current = openId
            return
        }
        if (!window.matchMedia("(min-width: 48rem)").matches) return

        const nextId = lastOpenId.current ?? firstId
        if (nextId) setParams({ chat: nextId }, { replace: true })
    }, [openId, firstId, setParams])

    return (
        <div className="flex h-dvh overflow-hidden bg-wall text-ink font-['Schibsted_Grotesk_Variable',sans-serif]">

            {/* The normal menu. Phones always keep it. */}
            <div className={showMenu ? "contents" : "contents md:hidden"}>
                <Sidebar />
            </div>

            {/* List of chats */}
            <div
                className={`w-full md:w-80 md:shrink-0 min-w-0 flex flex-col md:bg-[#dae7dc] ${showMenu ? "md:hidden" : ""
                    }`}
            >
                <div className="flex-1 min-h-0 overflow-y-auto px-3 pt-10 md:pt-4 pb-24 md:pb-6">
                    <button
                        type="button"
                        onClick={() => setMenuKey(pageKey)}
                        className={`hidden md:inline-flex items-center gap-2 min-h-11 px-3 rounded-md font-medium cursor-pointer hover:bg-[#c6dacb]/60 ${focus}`}
                    >
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            className="size-5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M19 12H5M11 6l-6 6 6 6" />
                        </svg>
                        Back to menu
                    </button>

                    <h1 className="px-3 md:pt-3 pb-4 text-3xl md:text-2xl font-bold tracking-[-0.02em]">
                        Visitor questions
                    </h1>

                    {status === "loading" && chats.length === 0 && <p className="px-3 text-muted">Loading...</p>}
                    {status === "failed" && <p className="px-3 pb-3 text-alert">Couldn't load the questions.</p>}
                    {status === "ready" && chats.length === 0 && (
                        <p className="px-3 text-muted">
                            No questions yet. When a visitor asks for an expert, their question will show here.
                        </p>
                    )}

                    <ul className="flex flex-col gap-1.5">
                        {sorted.map(chat => {
                            const { label, colours } = states[getState(chat)]
                            const selected = chat.conversation_id === openId

                            return (
                                <li key={chat.conversation_id}>
                                    <button
                                        type="button"
                                        onClick={() => setParams({ chat: chat.conversation_id })}
                                        aria-current={selected ? "true" : undefined}
                                        className={`w-full rounded-lg px-3 py-3 text-left cursor-pointer ${focus} ${selected ? "bg-[#c6dacb]" : "hover:bg-[#c6dacb]/50"
                                            }`}
                                    >
                                        <span className="block font-semibold leading-snug line-clamp-2 wrap-anywhere">
                                            {chat.title}
                                        </span>
                                        <span className="mt-1.5 flex items-center justify-between gap-3 text-sm">
                                            <span className="min-w-0 flex text-muted">
                                                <span className="truncate">{chat.user_name}</span>
                                                <span className="shrink-0">
                                                    , {dateFormat.format(new Date(chat.updated_at))}
                                                </span>
                                            </span>
                                            <span className={`shrink-0 rounded-full px-2.5 py-0.5 font-medium ${colours}`}>
                                                {label}
                                            </span>
                                        </span>
                                    </button>
                                </li>
                            )
                        })}
                    </ul>
                </div>

                <p className="hidden md:block mx-3 px-3 py-4 border-t border-line font-semibold truncate">
                    {user?.username}
                </p>
            </div>

            {/* The open chat. On phones it covers the whole screen. */}
            {openId ? (
                <main className="max-md:fixed max-md:inset-0 max-md:z-[45] md:flex-1 min-w-0">
                    <ExpertChat
                        key={openId}
                        chatId={openId}
                        side="expert"
                        onChanged={refresh}
                        onBack={() => setParams({})}
                        backLabel="Back to questions"
                        backClassName="md:hidden"
                    />
                </main>
            ) : (
                <main className="hidden md:flex flex-1 items-center justify-center p-8 text-muted">
                    {chats.length > 0 && <p>Choose a question to read it and reply.</p>}
                </main>
            )}

        </div>
    )
}

export default VisitorQuestions