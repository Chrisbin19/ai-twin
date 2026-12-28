import { useLayoutEffect, useState } from "react"
import type { FormEvent, KeyboardEvent, RefObject } from "react"

const MAX_LENGTH = 1000
const SHOW_COUNTER_AT = 900
const MAX_HEIGHT_PX = 144 // five lines and padding

type Props = {
    inputRef: RefObject<HTMLTextAreaElement | null>
    isReplying: boolean
    isOpening: boolean // a saved chat is loading
    onSend: (text: string) => void
    onStop: () => void
}

function ChatInput({ inputRef, isReplying, isOpening, onSend, onStop }: Props) {
    const [text, setText] = useState("")
    const canSend = text.trim() !== "" && !isReplying && !isOpening

    // grow with the text, up to five lines
    useLayoutEffect(() => {
        const input = inputRef.current
        if (!input) return
        input.style.height = "auto"
        input.style.height = `${Math.min(input.scrollHeight, MAX_HEIGHT_PX)}px`
    }, [text, inputRef])

    const submit = () => {
        if (!canSend) return
        onSend(text)
        setText("")
        inputRef.current?.focus()
    }

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault()
        submit()
    }

    const handleKeyDown = (event: KeyboardEvent) => {
        // isComposing: Enter is picking a word in a Malayalam or Hindi keyboard, not sending
        if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return
        event.preventDefault()
        submit()
    }

    const handleStop = () => {
        onStop()
        inputRef.current?.focus()
    }

    const button = "min-h-11 min-w-20 px-5 shrink-0 rounded font-semibold cursor-pointer chat-focus"

    return (
        // pulled up so it overlaps the pale area above
        <div className="relative -mt-8">
            <form
                onSubmit={handleSubmit}
                className="flex items-end gap-2 p-2 bg-white text-ink border-2 border-pine rounded-md focus-within:shadow-[0_0_0_3px_var(--color-marker)]"
            >
                <textarea
                    ref={inputRef}
                    value={text}
                    onChange={event => setText(event.target.value)}
                    onKeyDown={handleKeyDown}
                    maxLength={MAX_LENGTH}
                    rows={1}
                    aria-label="Your question"
                    placeholder="Type your question here"
                    className="flex-1 min-w-0 px-3 py-2.5 text-lg leading-6 placeholder:text-muted bg-transparent outline-none resize-none"
                />

                {isReplying ? (
                    <button key="stop" type="button" onClick={handleStop} aria-label="Stop reply" className={`${button} bg-shade hover:bg-line`}>
                        Stop
                    </button>
                ) : (
                    <button key="send" type="submit" disabled={!canSend} className={`${button} bg-pine text-white hover:bg-pine-deep disabled:bg-shade disabled:text-muted disabled:cursor-not-allowed`}>
                        Ask
                    </button>
                )}
            </form>

            {text.length >= SHOW_COUNTER_AT && (
                <p className="mt-1.5 text-right text-sm text-mist">{text.length} / {MAX_LENGTH}</p>
            )}
        </div>
    )
}

export default ChatInput
