import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import "@fontsource-variable/schibsted-grotesk";
import { useAuth } from "../../auth/AuthContext";

const focus =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#251447]";

// Use questions your uploaded documents can really answer
const examples = [
    "What should I bring to my first appointment?",
    "How do I prepare for a blood test?",
];

const steps = [
    {
        title: "Ask in your own words",
        text: "Log in and type your question. One assistant covers all our experts, so there is no one to choose.",
    },
    {
        title: "Check where the answer came from",
        text: "Answers are based on documents our experts have made public, and each one names the document it used.",
    },
    {
        title: "Go to a person when you need one",
        text: "For advice about your own situation, contact the relevant expert or your care team.",
    },
];

// Two matching speech bubbles: the expert and their twin
function Logo() {
    const bubble = "M3 0h14a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H8l-5 5v-5a3 3 0 0 1-3-3V3a3 3 0 0 1 3-3z";
    return (
        <svg viewBox="0 0 30 29" className="h-7 w-auto" aria-hidden="true">
            <path d={bubble} fill="#251447" />
            <path d={bubble} transform="translate(9 8)" fill="#ffdf5d" stroke="#fff" strokeWidth="2" />
        </svg>
    );
}

function Dashboard() {
    const { user, loading, logout } = useAuth();
    const navigate = useNavigate();
    const [question, setQuestion] = useState("");

    const handleAsk = (e: FormEvent) => {
        e.preventDefault();
        const trimmed = question.trim();
        if (!trimmed) return;
        // The chat page can read this with useLocation().state?.question
        navigate("/chat", { state: { question: trimmed } });
    };

    return (
        <div className="min-h-screen bg-white text-[#251447] font-['Schibsted_Grotesk_Variable',sans-serif]">

            {/* Navbar */}
            <nav className="sticky top-0 z-50 bg-white border-b border-[#dcd9e3]">
                <div className="max-w-6xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-4">

                    <div className="flex items-center gap-5 md:gap-9">
                        <Link to="/" className={`flex items-center gap-2.5 text-lg font-bold whitespace-nowrap ${focus}`}>
                            <Logo />
                            AI Twin
                        </Link>

                        <Link to="/chat" className={`text-sm hover:underline underline-offset-4 ${focus}`}>
                            Chat
                        </Link>

                        <a href="#how-it-works" className={`hidden md:block text-sm hover:underline underline-offset-4 ${focus}`}>
                            How it works
                        </a>

                        {user?.role === "expert" && (
                            <Link to="/expert/upload" className={`hidden sm:block text-sm hover:underline underline-offset-4 ${focus}`}>
                                Upload files
                            </Link>
                        )}
                    </div>

                    {!loading && (user ? (
                        <div className="flex items-center gap-4 text-sm">
                            <span className="hidden sm:block max-w-40 truncate font-semibold">
                                {user.username}
                            </span>
                            <button onClick={logout} className={`cursor-pointer whitespace-nowrap underline underline-offset-4 decoration-[#b5afc2] hover:decoration-[#251447] ${focus}`}>
                                Log out
                            </button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-4 text-sm whitespace-nowrap">
                            <Link to="/login" className={`hover:underline underline-offset-4 ${focus}`}>
                                Log in
                            </Link>
                            <Link to="/register" className={`px-4 py-2 rounded bg-[#251447] text-white font-semibold hover:bg-[#3b2468] ${focus}`}>
                                Sign up
                            </Link>
                        </div>
                    ))}

                </div>
            </nav>

            {/* Hero */}
            <header className="max-w-6xl mx-auto px-5 md:px-8 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-[1fr_1.05fr] gap-12 lg:gap-16 items-center">

                <div>
                    <h1 className="text-[2.6rem] md:text-6xl font-bold leading-[1.02] tracking-[-0.035em] text-balance">
                        Ask our experts, even when they're busy.
                    </h1>

                    <p className="mt-6 text-lg leading-relaxed text-[#5a5069] max-w-md">
                        AI Twin answers from documents our experts have shared,
                        and shows you which one it used.
                    </p>

                    <form onSubmit={handleAsk} className="mt-9 max-w-lg">
                        <div className="border-2 border-[#251447] rounded-lg bg-white focus-within:shadow-[5px_5px_0_#ffdf5d] transition-shadow motion-reduce:transition-none">
                            <label htmlFor="question" className="block px-4 pt-4 text-sm font-semibold">
                                What would you like to know?
                            </label>

                            <textarea
                                id="question"
                                rows={2}
                                required
                                value={question}
                                onChange={(e) => setQuestion(e.target.value)}
                                onKeyDown={(e) => {
                                    // Enter sends, Shift+Enter adds a new line
                                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                                        e.preventDefault();
                                        e.currentTarget.form?.requestSubmit();
                                    }
                                }}
                                placeholder="Type your question here"
                                className="block w-full resize-none px-4 py-2 text-lg leading-snug placeholder:text-[#756c84] outline-none"
                            />

                            <div className="flex justify-end px-3 pb-3">
                                <button type="submit" className={`h-10 px-6 rounded bg-[#251447] text-white font-semibold cursor-pointer hover:bg-[#3b2468] ${focus}`}>
                                    Ask
                                </button>
                            </div>
                        </div>

                        <p className="mt-5 text-sm text-[#5a5069]">Or try one of these:</p>
                        <ul className="mt-2 flex flex-col items-start gap-2 text-sm">
                            {examples.map((example) => (
                                <li key={example}>
                                    <button
                                        type="button"
                                        onClick={() => setQuestion(example)}
                                        className={`text-left cursor-pointer underline underline-offset-4 decoration-[#b5afc2] hover:decoration-[#251447] ${focus}`}
                                    >
                                        {example}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </form>
                </div>

                {/* Example: an answer on top of the page it came from */}
                <figure>
                    <div className="bg-[#eceaf1] px-5 pt-6 sm:px-8 sm:pt-8">

                        <p className="ml-auto w-fit max-w-[85%] bg-[#251447] text-white px-4 py-3 rounded-lg rounded-br-none">
                            What should I bring to my first appointment?
                        </p>

                        <p className="mt-5 max-w-[92%] leading-relaxed">
                            Bring a list of your medications and supplements, and
                            any forms the clinic asked for.
                            <span className="ml-1.5 px-1.5 bg-[#ffdf5d] text-sm font-bold">
                                1
                            </span>
                        </p>

                        <div className="mt-7 bg-white px-5 sm:px-8 pt-5 pb-7 border border-b-0 border-[#cfcad9]">
                            <div className="flex items-baseline gap-3 text-sm">
                                <span className="px-1.5 bg-[#ffdf5d] font-bold">1</span>
                                <span className="font-semibold">First appointment guide</span>
                                <span className="ml-auto whitespace-nowrap text-[#5a5069]">Page 2</span>
                            </div>
                            <p className="mt-4 text-[0.94rem] leading-7 text-[#5a5069]">
                                Please arrive ten minutes early.{" "}
                                <mark className="bg-[#ffdf5d] text-[#251447] box-decoration-clone py-0.5">
                                    Bring a current list of medications and
                                    supplements, and any forms we sent you.
                                </mark>{" "}
                                You may also want to write down your questions
                                beforehand.
                            </p>
                        </div>

                    </div>
                    <figcaption className="mt-3 text-sm text-[#5a5069]">
                        An example answer, with the passage it came from.
                    </figcaption>
                </figure>

            </header>

            {/* How it works */}
            <section id="how-it-works" className="scroll-mt-16 border-t border-[#dcd9e3]">
                <div className="max-w-6xl mx-auto px-5 md:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-8 lg:gap-16">

                    <h2 className="text-3xl md:text-4xl font-bold tracking-[-0.025em]">
                        How it works
                    </h2>

                    <ol className="divide-y divide-[#dcd9e3]">
                        {steps.map((step) => (
                            <li key={step.title} className="py-6 first:pt-1 last:pb-0 grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-8">
                                <h3 className="text-lg font-semibold leading-snug">{step.title}</h3>
                                <p className="leading-relaxed text-[#5a5069]">{step.text}</p>
                            </li>
                        ))}
                    </ol>

                </div>
            </section>

            <footer className="bg-[#251447] text-white">
                <p className="max-w-6xl mx-auto px-5 md:px-8 py-8 text-sm leading-relaxed">
                    AI Twin can make mistakes and doesn't replace professional
                    advice. In an emergency, call your local emergency number.
                </p>
            </footer>

        </div>
    );
}

export default Dashboard;