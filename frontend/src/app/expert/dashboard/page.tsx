import { Link } from "react-router-dom";
import "@fontsource-variable/schibsted-grotesk";
import { useAuth } from "../../../auth/AuthContext";
import { useExpertChats } from "../../../hooks/useExpertChats";
import type { ExpertChatSummary } from "../../../types/expertChat";
import Sidebar from "../sidebar/page";

const focus =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine";

const dateFormat = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });

const newestFirst = (a: ExpertChatSummary, b: ExpertChatSummary) =>
    new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();

type ChatState = "waiting" | "replied" | "closed";

const getState = (chat: ExpertChatSummary): ChatState => {
    if (chat.status === "ACTIVE" && chat.last_role !== "expert") return "waiting";
    return chat.status === "CLOSED" ? "closed" : "replied";
};

const states: Record<ChatState, { label: string; colours: string }> = {
    waiting: { label: "Waiting for you", colours: "bg-[#fbefc2] text-[#665010]" },
    replied: { label: "You replied", colours: "bg-[#d0e8d9] text-[#1f5a4b]" },
    closed: { label: "Closed", colours: "bg-[#dae6f0] text-[#35546d]" },
};

function ExpertDashboard() {
    const { user } = useAuth();
    const { chats, status } = useExpertChats();

    const waiting = chats.filter((chat) => getState(chat) === "waiting");
    const answered = chats.filter((chat) => getState(chat) !== "waiting");
    const closedCount = answered.filter((chat) => getState(chat) === "closed").length;

    const recent = [...waiting.sort(newestFirst), ...answered.sort(newestFirst)].slice(0, 5);

    const tiles: { state: ChatState; count: number; note: string }[] = [
        {
            state: "waiting",
            count: waiting.length,
            note: waiting.length === 0 ? "Nothing needs a reply" : "Not answered by your documents",
        },
        { state: "replied", count: answered.length - closedCount, note: "Answered by you" },
        { state: "closed", count: closedCount, note: "No reply needed" },
    ];

    return (
        <div className="flex min-h-screen bg-wall text-ink font-['Schibsted_Grotesk_Variable',sans-serif]">

            <Sidebar />

            <main className="flex-1 min-w-0 px-5 md:px-10 xl:px-14 pt-10 md:pt-12 pb-24">
                <div className="max-w-5xl flex flex-col gap-10">

                    {/* Heading */}
                    <header className="flex flex-wrap items-center justify-between gap-5">
                        <div className="min-w-0">
                            <h1 className="text-4xl md:text-[2.75rem] font-bold leading-tight tracking-[-0.03em] wrap-anywhere">
                                Welcome back, {user?.username}
                            </h1>
                            <p className="mt-2 text-lg text-muted">
                                See what visitors are asking your twin.
                            </p>
                        </div>

                        <Link
                            to="/expert/upload"
                            className={`inline-flex items-center min-h-11 px-5 rounded-md bg-[#cbe3d4] text-ink font-semibold hover:bg-[#bbd8c6] ${focus}`}
                        >
                            Upload a document
                        </Link>
                    </header>

                    {/* Chat counts */}
                    <section aria-label="Chat counts" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {tiles.map(({ state, count, note }) => (
                            <div key={state} className={`rounded-xl px-6 py-5 ${states[state].colours}`}>
                                <p className="font-medium">{states[state].label}</p>
                                <p className="mt-2 text-4xl font-semibold text-ink">
                                    {status === "ready" ? count : "–"}
                                </p>
                                <p className="mt-1 text-sm">
                                    {status === "loading" && "Loading..."}
                                    {status === "failed" && "Not available"}
                                    {status === "ready" && note}
                                </p>
                            </div>
                        ))}
                    </section>

                    {/* Recent chats */}
                    <section>
                        <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-2 pb-4 border-b border-line">
                            <h2 className="text-2xl font-bold tracking-[-0.02em]">
                                Recent chats
                            </h2>
                            {chats.length > 0 && (
                                <Link to="/expert/questions" className={`underline underline-offset-4 ${focus}`}>
                                    See all visitor questions
                                </Link>
                            )}
                        </div>

                        {recent.length === 0 ? (
                            <p className="py-5 text-muted">
                                {status === "loading" && "Loading questions..."}
                                {status === "failed" && "Couldn't load the questions"}
                                {status === "ready" &&
                                    "When the documents can't answer a visitor, they can send their question to you."}
                            </p>
                        ) : (
                            <ul className="divide-y divide-line">
                                {recent.map((chat) => {
                                    const { label, colours } = states[getState(chat)];

                                    return (
                                        <li
                                            key={chat.conversation_id}
                                            className="py-4 grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_8.5rem_4rem] items-center gap-x-6 gap-y-2"
                                        >
                                            <Link
                                                to={`/expert/questions?chat=${chat.conversation_id}`}
                                                className={`col-span-2 sm:col-span-1 min-w-0 font-semibold wrap-anywhere underline-offset-4 hover:underline ${focus}`}
                                            >
                                                {chat.title}
                                            </Link>
                                            <span className={`justify-self-start rounded-full px-3 py-0.5 text-sm font-medium ${colours}`}>
                                                {label}
                                            </span>
                                            <span className="text-right whitespace-nowrap text-muted">
                                                {dateFormat.format(new Date(chat.updated_at))}
                                            </span>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </section>

                </div>
            </main>

        </div>
    );
}

export default ExpertDashboard;