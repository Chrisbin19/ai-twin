// Save as: src/app/expert/questions/page.tsx
import { useSearchParams } from "react-router-dom"
import "@fontsource-variable/schibsted-grotesk"
import ExpertChat from "../../../components/chat/ExpertChat"
import { useExpertChats } from "../../../hooks/useExpertChats"
import type { ExpertChatSummary } from "../../../types/expertChat"
import Sidebar from "../sidebar/page"

const focus =
    "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#251447]"

const dateFormat = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" })

function VisitorQuestions() {
    const { chats, status, refresh } = useExpertChats()
    const [params, setParams] = useSearchParams()
    const openId = params.get("chat") // kept in the address, so a refresh keeps the chat open

    const isOpen = (chat: ExpertChatSummary) => chat.status === "ACTIVE"
    const groups = [
        { title: "Waiting for you", chats: chats.filter(chat => isOpen(chat) && chat.last_role !== "expert") },
        { title: "You replied", chats: chats.filter(chat => isOpen(chat) && chat.last_role === "expert") },
        { title: "Closed", chats: chats.filter(chat => !isOpen(chat)) },
    ].filter(group => group.chats.length > 0)

    return (
        <div className="flex h-dvh overflow-hidden bg-white text-[#251447] font-['Schibsted_Grotesk_Variable',sans-serif]">

            <Sidebar />

            {/* List of chats */}
            <div className="w-full md:w-80 md:shrink-0 min-w-0 overflow-y-auto md:border-r border-[#dcd9e3] pb-24 md:pb-6">
                <h1 className="px-5 pt-10 md:pt-6 pb-4 text-3xl font-bold tracking-[-0.03em]">
                    Visitor questions
                </h1>

                {status === "loading" && <p className="px-5 text-[#5a5069]">Loading...</p>}
                {status === "failed" && <p className="px-5 text-[#b3261e]">Couldn't load the questions.</p>}
                {status === "ready" && chats.length === 0 && (
                    <p className="px-5 text-[#5a5069]">
                        No questions yet. When a visitor asks for an expert, their question will show here.
                    </p>
                )}

                {groups.map(group => (
                    <section key={group.title} className="mt-4">
                        <h2 className="px-5 pb-2 text-sm font-semibold text-[#5a5069]">
                            {group.title} ({group.chats.length})
                        </h2>
                        <ul className="border-t border-[#dcd9e3]">
                            {group.chats.map(chat => (
                                <li key={chat.conversation_id} className="border-b border-[#dcd9e3]">
                                    <button
                                        type="button"
                                        onClick={() => setParams({ chat: chat.conversation_id })}
                                        aria-current={chat.conversation_id === openId ? "true" : undefined}
                                        className={`w-full px-5 py-3 text-left cursor-pointer ${focus} ${
                                            chat.conversation_id === openId ? "bg-[#eceaf1]" : "hover:bg-[#f5f4f8]"
                                        }`}
                                    >
                                        <span className="block font-semibold leading-snug line-clamp-2 wrap-anywhere">
                                            {chat.title}
                                        </span>
                                        <span className="mt-1 flex justify-between gap-3 text-sm text-[#5a5069]">
                                            <span className="truncate">{chat.user_name}</span>
                                            <span className="shrink-0">{dateFormat.format(new Date(chat.updated_at))}</span>
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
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
                <main className="hidden md:flex flex-1 items-center justify-center p-8 text-[#5a5069]">
                    {chats.length > 0 && <p>Choose a question to read it and reply.</p>}
                </main>
            )}

        </div>
    )
}

export default VisitorQuestions