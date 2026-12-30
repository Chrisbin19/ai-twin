// Save as: src/components/chat/EmergencyCard.tsx
type Props = { text: string }

const fallback =
    "Please don't wait for a reply here or an appointment. Call 112, or 108 for an ambulance, right now, and stay with someone if you can."

const button =
    "flex-1 min-h-12 px-4 flex items-center justify-center gap-2.5 rounded-lg border-2 border-alert text-[1.0625rem] font-bold whitespace-nowrap focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-alert"

/** Shown instead of a normal answer. Read out by screen readers as soon as it appears. */
function EmergencyCard({ text }: Props) {
    return (
        <div role="alert" className="w-full p-5 sm:p-6 rounded-2xl border border-[#e3a9a3] bg-[#fdf1ef] text-ink">
            <div className="flex items-start gap-4">
                <span className="max-sm:hidden shrink-0 w-11 h-11 rounded-full bg-[#f8d9d5] text-alert flex items-center justify-center">
                    <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        className="w-6 h-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M12 3.5L2.5 20h19zM12 10v4.5M12 17.3v.1" />
                    </svg>
                </span>
                <div className="min-w-0">
                    <p className="text-xl font-bold leading-snug text-alert">This may be an emergency</p>
                    <p className="mt-1 leading-relaxed whitespace-pre-wrap wrap-anywhere">
                        {text.replaceAll("**", "").trim() || fallback}
                    </p>
                </div>
            </div>

            <div className="mt-5 flex flex-col sm:flex-row gap-3">
                <a href="tel:112" className={`${button} bg-alert text-white hover:brightness-90`}>
                    <PhoneIcon />
                    Call 112
                </a>
                <a href="tel:108" className={`${button} bg-white text-alert hover:bg-[#f8d9d5]`}>
                    <PhoneIcon />
                    Call 108 (ambulance)
                </a>
            </div>
        </div>
    )
}

function PhoneIcon() {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="w-5 h-5 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M6.5 3.5h3l1.7 4.3L9 9.4a12 12 0 0 0 5.6 5.6l1.6-2.2 4.3 1.7v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z" />
        </svg>
    )
}

export default EmergencyCard