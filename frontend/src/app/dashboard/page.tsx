import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import "@fontsource-variable/schibsted-grotesk";
import { useAuth } from "../../auth/AuthContext";
import AccountMenu from "../../components/account/AccountMenu";
import Logo from "../../components/brand/Logo";

const focus =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine";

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

function Dashboard() {
    const { user, loading } = useAuth();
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
        <div className="min-h-screen bg-wall text-ink font-['Schibsted_Grotesk_Variable',sans-serif]">

            {/* Navbar */}
            <nav aria-label="Main" className="sticky top-0 z-50 bg-wall border-b border-line">
                <div className="max-w-6xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-4">

                    <div className="shrink-0 flex items-center gap-6 md:gap-8">
                        <Link to="/" className={`inline-flex rounded md:mr-3 ${focus}`}>
                            <Logo />
                        </Link>

                        <Link to="/chat" className={`nav-link ${focus}`}>
                            <span>Chat</span>
                        </Link>

                        <a href="#how-it-works" className={`nav-link max-md:hidden ${focus}`}>
                            <span>How it works</span>
                        </a>

                        {user?.role === "expert" && (
                            <Link to="/expert/upload" className={`nav-link max-md:hidden ${focus}`}>
                                <span>Upload files</span>
                            </Link>
                        )}
                    </div>

                    {!loading && (user ? (
                        <AccountMenu place="header" />
                    ) : (
                        <div className="flex items-center gap-5">
                            <Link to="/login" className={`nav-link ${focus}`}>
                                <span>Log in</span>
                            </Link>
                            <Link to="/register" className={`inline-flex items-center min-h-11 px-5 rounded bg-pine text-white font-semibold whitespace-nowrap hover:bg-pine-deep ${focus}`}>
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

                    <p className="mt-6 text-lg leading-relaxed text-muted max-w-md">
                        AI Twin answers from documents our experts have shared,
                        and shows you which one it used.
                    </p>

                    <form onSubmit={handleAsk} className="mt-9 max-w-lg">
                        <div className="border-2 border-pine rounded-lg bg-white focus-within:shadow-[0_0_0_3px_var(--color-marker)] transition-shadow motion-reduce:transition-none">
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
                                className="block w-full resize-none px-4 py-2 text-lg leading-snug placeholder:text-muted outline-none"
                            />

                            <div className="flex justify-end px-3 pb-3">
                                <button type="submit" className={`h-10 px-6 rounded bg-pine text-white font-semibold cursor-pointer hover:bg-pine-deep ${focus}`}>
                                    Ask
                                </button>
                            </div>
                        </div>

                        <p className="mt-5 text-sm text-muted">Or try one of these:</p>
                        <ul className="mt-2 flex flex-col items-start gap-2 text-sm">
                            {examples.map((example) => (
                                <li key={example}>
                                    <button
                                        type="button"
                                        onClick={() => setQuestion(example)}
                                        className={`text-left cursor-pointer underline underline-offset-4 decoration-line-strong hover:decoration-pine ${focus}`}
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
                    <div className="bg-shade px-5 pt-6 sm:px-8 sm:pt-8">

                        <p className="ml-auto w-fit max-w-[85%] bg-pine text-white px-4 py-3 rounded-lg rounded-br-none">
                            What should I bring to my first appointment?
                        </p>

                        <p className="mt-5 max-w-[92%] leading-relaxed">
                            Bring a list of your medications and supplements, and
                            any forms the clinic asked for.
                            <span className="ml-1.5 px-1.5 bg-marker text-sm font-bold">
                                1
                            </span>
                        </p>

                        <div className="mt-7 bg-white px-5 sm:px-8 pt-5 pb-7 border border-b-0 border-line">
                            <div className="flex items-baseline gap-3 text-sm">
                                <span className="px-1.5 bg-marker font-bold">1</span>
                                <span className="font-semibold">First appointment guide</span>
                                <span className="ml-auto whitespace-nowrap text-muted">Page 2</span>
                            </div>
                            <p className="mt-4 text-[0.94rem] leading-7 text-muted">
                                Please arrive ten minutes early.{" "}
                                <mark className="bg-marker text-ink box-decoration-clone py-0.5">
                                    Bring a current list of medications and
                                    supplements, and any forms we sent you.
                                </mark>{" "}
                                You may also want to write down your questions
                                beforehand.
                            </p>
                        </div>

                    </div>
                    <figcaption className="mt-3 text-sm text-muted">
                        An example answer, with the passage it came from.
                    </figcaption>
                </figure>

            </header>

            {/* How it works */}
            <section id="how-it-works" className="scroll-mt-16 border-t border-line">
                <div className="max-w-6xl mx-auto px-5 md:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-8 lg:gap-16">

                    <h2 className="text-3xl md:text-4xl font-bold tracking-[-0.025em]">
                        How it works
                    </h2>

                    <ol className="divide-y divide-line">
                        {steps.map((step) => (
                            <li key={step.title} className="py-6 first:pt-1 last:pb-0 grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-8">
                                <h3 className="text-lg font-semibold leading-snug">{step.title}</h3>
                                <p className="leading-relaxed text-muted">{step.text}</p>
                            </li>
                        ))}
                    </ol>

                </div>
            </section>

            <footer className="bg-pine text-white">
                <p className="max-w-6xl mx-auto px-5 md:px-8 py-8 text-sm leading-relaxed">
                    AI Twin can make mistakes and doesn't replace professional
                    advice. In an emergency, call your local emergency number.
                </p>
            </footer>

        </div>
    );
}

export default Dashboard;