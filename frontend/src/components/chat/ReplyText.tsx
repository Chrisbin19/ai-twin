import type { ReactNode } from "react"
import Markdown from "react-markdown"
import type { Components } from "react-markdown"

type Props = {
    text: string
    isStreaming: boolean
}

// anything else, such as links and images, is shown as plain text
const allowed = ["p", "strong", "em", "ul", "ol", "li", "br", "h1", "h2", "h3", "h4", "h5", "h6"]

const Heading = ({ children }: { children?: ReactNode }) => <p className="font-bold">{children}</p>

const components: Components = {
    p: ({ children }) => <p className="whitespace-pre-line">{children}</p>,
    strong: ({ children }) => <strong className="font-bold">{children}</strong>,
    ul: ({ children }) => <ul className="pl-5 list-disc flex flex-col gap-1.5">{children}</ul>,
    ol: ({ children, start }) => <ol start={start} className="pl-6 list-decimal flex flex-col gap-1.5">{children}</ol>,
    h1: Heading,
    h2: Heading,
    h3: Heading,
    h4: Heading,
    h5: Heading,
    h6: Heading,
}

/** The AI's reply. It writes Markdown, such as **bold** and lists. */
function ReplyText({ text, isStreaming }: Props) {
    return (
        <div className={`chat-reply flex flex-col gap-3 ${isStreaming ? "is-streaming" : ""}`}>
            <Markdown allowedElements={allowed} unwrapDisallowed components={components}>
                {isStreaming ? closeBold(text) : text}
            </Markdown>
        </div>
    )
}

/** While "**some te" is still arriving, close it, so the ** never shows. */
function closeBold(text: string) {
    const isOpen = text.split("**").length % 2 === 0
    if (!isOpen) return text
    const ready = text.trimEnd()
    return ready.endsWith("**") ? ready.slice(0, -2) : `${ready.replace(/\*$/, "")}**`
}

export default ReplyText
