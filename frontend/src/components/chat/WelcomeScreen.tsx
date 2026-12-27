import { CalendarIcon, ClipboardIcon, ClockIcon, DropIcon } from "./icons"

const QUESTIONS = [
    { Icon: ClockIcon, title: "Clinic hours", question: "When is the clinic open?" },
    { Icon: CalendarIcon, title: "Appointments", question: "How do I book or cancel an appointment?" },
    { Icon: ClipboardIcon, title: "First visit", question: "What should I bring to my first visit?" },
    { Icon: DropIcon, title: "Blood tests", question: "How do I prepare for a fasting blood test?" },
]

function WelcomeScreen({ onAsk }: { onAsk: (question: string) => void }) {
    return (
        <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16 flex flex-col items-center chat-enter">

            <span className="w-16 h-16 bg-violet-600 rounded-2xl flex items-center justify-center text-white text-3xl shadow-[0_12px_40px_rgba(124,58,237,0.35)]" aria-hidden="true">
                ✧
            </span>

            <h2 className="mt-7 text-2xl sm:text-3xl font-bold text-[#251447] text-center">
                How can I help you today?
            </h2>
            <p className="mt-3 max-w-md text-[15px] text-gray-600 text-center leading-relaxed">
                Ask about clinic hours, appointments or general health information.
            </p>

            <div className="mt-9 w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
                {QUESTIONS.map(({ Icon, title, question }) => (
                    <button
                        key={title}
                        type="button"
                        onClick={() => onAsk(question)}
                        className="group flex items-start gap-4 p-4 text-left bg-white border border-gray-200 rounded-2xl hover:border-violet-300 hover:shadow-md hover:-translate-y-0.5 transition duration-200 chat-focus"
                    >
                        <span className="w-10 h-10 shrink-0 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center group-hover:bg-violet-100 transition">
                            <Icon />
                        </span>
                        <span>
                            <span className="block text-sm font-semibold text-[#251447]">{title}</span>
                            <span className="block mt-1 text-sm text-gray-600 leading-snug">{question}</span>
                        </span>
                    </button>
                ))}
            </div>

        </div>
    )
}

export default WelcomeScreen
