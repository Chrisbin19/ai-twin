const QUESTIONS = [
    { topic: "Clinic hours", question: "When is the clinic open?" },
    { topic: "Appointments", question: "How do I book or cancel an appointment?" },
    { topic: "First visit", question: "What should I bring to my first visit?" },
    { topic: "Blood tests", question: "How do I prepare for a fasting blood test?" },
]

type Props = { hidden: boolean; onAsk: (question: string) => void }

/** Questions to pick from, listed like a clinic's reception board. Folds away once a chat starts. */
function CommonQuestions({ hidden, onAsk }: Props) {
    return (
        <div className="chat-board" inert={hidden}>
            <div className="min-h-0 overflow-hidden">
                <ul className="pt-5 pb-3 sm:pt-8 sm:pb-6 grid @2xl:grid-cols-2 gap-x-12">
                    {QUESTIONS.map(({ topic, question }) => (
                        <li key={topic} className="border-b border-pine-line">
                            <button
                                type="button"
                                onClick={() => onAsk(question)}
                                className="group w-full min-h-12 sm:min-h-14 py-2 text-left cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-marker"
                            >
                                <span className="block font-semibold leading-snug group-hover:text-marker">{topic}</span>
                                <span className="block text-[0.9375rem] leading-snug text-mist">{question}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    )
}

export default CommonQuestions
