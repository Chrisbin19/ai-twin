import { useEffect, useState } from "react"

const SLOW_AFTER_MS = 5000

function TypingIndicator() {
    const [isSlow, setIsSlow] = useState(false)

    useEffect(() => {
        const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS)
        return () => clearTimeout(timer)
    }, [])

    return (
        <p role="status">
            <span className="chat-reading">
                {isSlow ? "Still looking, this is taking longer than usual" : "Looking this up"}
            </span>
        </p>
    )
}

export default TypingIndicator
