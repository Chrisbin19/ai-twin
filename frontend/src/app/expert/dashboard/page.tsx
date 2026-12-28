// Save as: src/app/expert/dashboard/page.tsx
import { Link } from "react-router-dom";
import "@fontsource-variable/schibsted-grotesk";
import { useAuth } from "../../../auth/AuthContext";
import { useExpertChats } from "../../../hooks/useExpertChats";
import type { ExpertChatSummary } from "../../../types/expertChat";
import Sidebar from "../sidebar/page";

const focus =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#251447]";

const dateFormat = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });

const isWaiting = (chat: ExpertChatSummary) =>
    chat.status === "ACTIVE" && chat.last_role !== "expert";

function ExpertDashboard() {
    const { user } = useAuth();
    const { chats, status } = useExpertChats();
    const waiting = chats.filter(isWaiting);
    const answered = chats.filter((chat) => !isWaiting(chat));

    return (
        <div className="flex min-h-screen bg-white text-[#251447] font-['Schibsted_Grotesk_Variable',sans-serif]">

            <Sidebar />

            <main className="flex-1 min-w-0 px-5 md:px-10 xl:px-14 pt-10 md:pt-12 pb-24">
                <div className="max-w-5xl flex flex-col gap-12">

                    {/* Heading */}
                    <header className="flex flex-wrap items-end justify-between gap-5">
                        <div className="min-w-0">
                            <h1 className="text-4xl md:text-[2.75rem] font-bold leading-tight tracking-[-0.03em] wrap-anywhere">
                                Welcome back, {user?.username}
                            </h1>
                            <p className="mt-2 text-lg text-[#5a5069]">
                                See what visitors are asking your twin.
                            </p>
                        </div>

                        <Link
                            to="/expert/upload"
                            className={`inline-flex items-center min-h-12 px-6 rounded bg-[#251447] text-white font-semibold hover:bg-[#3b2468] ${focus}`}
                        >
                            Upload a document
                        </Link>
                    </header>

                    {/* Questions waiting for a reply */}
                    <section className="bg-[#251447] text-white px-5 py-7 sm:px-10 sm:py-9 grid grid-cols-1 lg:grid-cols-[1fr_1.3fr] gap-x-12 gap-y-7">
                        <div>
                            <h2 className="text-3xl font-bold leading-[1.12] tracking-[-0.025em] text-balance">
                                {status === "loading" && "Loading questions..."}
                                {status === "failed" && "Couldn't load the questions"}
                                {status === "ready" && (waiting.length === 0
                                    ? "No questions waiting"
                                    : `${waiting.length} ${waiting.length === 1 ? "question" : "questions"} waiting for you`)}
                            </h2>
                            <p className="mt-3 max-w-[36ch] leading-relaxed text-[#d8cfee]">
                                {waiting.length === 0
                                    ? "When the documents can't answer a visitor, they can send their question to you."
                                    : "The documents couldn't answer these, so visitors are asking you."}
                            </p>
                        </div>

                        {waiting.length > 0 && (
                            <ul className="divide-y divide-[#6a578f]">
                                {waiting.slice(0, 5).map((chat) => (
                                    <li key={chat.conversation_id} className="py-3.5 first:pt-0 last:pb-0 flex items-baseline justify-between gap-5">
                                        <Link
                                            to={`/expert/questions?chat=${chat.conversation_id}`}
                                            className="min-w-0 font-semibold wrap-anywhere underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                                        >
                                            {chat.title}
                                        </Link>
                                        <span className="shrink-0 text-sm text-[#d8cfee]">
                                            {dateFormat.format(new Date(chat.updated_at))}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    {/* Answered questions */}
                    <section>
                        <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-2 pb-4 border-b border-[#dcd9e3]">
                            <h2 className="text-2xl font-bold tracking-[-0.02em]">
                                Recent chats
                            </h2>
                            {chats.length > 0 && (
                                <Link to="/expert/questions" className={`underline underline-offset-4 ${focus}`}>
                                    See all visitor questions
                                </Link>
                            )}
                        </div>

                        {answered.length === 0 ? (
                            <p className="py-5 text-[#5a5069]">
                                Chats you have replied to or closed will show here.
                            </p>
                        ) : (
                            <ul className="divide-y divide-[#dcd9e3]">
                                {answered.slice(0, 5).map((chat) => (
                                    <li key={chat.conversation_id} className="py-4 grid grid-cols-1 lg:grid-cols-[1.4fr_1fr_5.5rem] gap-x-8 gap-y-1.5">
                                        <Link
                                            to={`/expert/questions?chat=${chat.conversation_id}`}
                                            className={`font-semibold wrap-anywhere underline-offset-4 hover:underline ${focus}`}
                                        >
                                            {chat.title}
                                        </Link>
                                        <span className="text-[#5a5069]">
                                            {chat.status === "CLOSED" ? "Closed" : "You replied"}
                                        </span>
                                        <span className="text-[#5a5069]">
                                            {dateFormat.format(new Date(chat.updated_at))}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                </div>
            </main>

        </div>
    );
}

export default ExpertDashboard;