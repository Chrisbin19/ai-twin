import { useEffect, useState } from "react"

const SLOW_AFTER_MS = 5000

function TypingIndicator() {
    const [isSlow, setIsSlow] = useState(false)

    useEffect(() => {
        const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS)
        return () => clearTimeout(timer)
    }, [])

    return (
        <div role="status" className="flex items-center gap-3 h-6">
            <span className="flex gap-1.5" aria-hidden="true">
                <span className="chat-dot" />
                <span className="chat-dot" />
                <span className="chat-dot" />
            </span>
            <span className={isSlow ? "text-sm text-gray-500" : "sr-only"}>
                {isSlow ? "Still working on it..." : "Writing a reply"}
            </span>
        </div>
    )
}

export default TypingIndicator
