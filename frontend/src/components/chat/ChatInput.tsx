import { useLayoutEffect, useState } from "react"
import type { FormEvent, KeyboardEvent, RefObject } from "react"
import { SendIcon, StopIcon } from "./icons"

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

    const roundButton = "w-10 h-10 shrink-0 rounded-xl flex items-center justify-center text-white transition chat-focus"

    return (
        <div className="px-3 sm:px-6 pt-2 pb-3">
            <div className="max-w-3xl mx-auto">

                <form
                    onSubmit={handleSubmit}
                    className="flex items-end gap-2 p-2 bg-white border border-gray-300 rounded-2xl shadow-[0_8px_30px_rgba(37,20,71,0.08)] focus-within:border-violet-500 focus-within:ring-3 focus-within:ring-violet-100 transition"
                >
                    <textarea
                        ref={inputRef}
                        value={text}
                        onChange={event => setText(event.target.value)}
                        onKeyDown={handleKeyDown}
                        maxLength={MAX_LENGTH}
                        rows={1}
                        aria-label="Your question"
                        placeholder="Ask about the clinic..."
                        className="flex-1 min-w-0 px-3 py-2 text-base leading-6 text-gray-900 placeholder:text-gray-500 bg-transparent outline-none resize-none"
                    />

                    {isReplying ? (
                        <button key="stop" type="button" onClick={handleStop} aria-label="Stop reply" className={`${roundButton} bg-[#251447] hover:bg-[#3a2860]`}>
                            <StopIcon />
                        </button>
                    ) : (
                        <button key="send" type="submit" disabled={!canSend} aria-label="Send" className={`${roundButton} bg-violet-600 hover:bg-violet-700 disabled:bg-gray-300 disabled:cursor-not-allowed`}>
                            <SendIcon />
                        </button>
                    )}
                </form>

                {text.length >= SHOW_COUNTER_AT && (
                    <p className="mt-1.5 text-right text-xs text-gray-600">{text.length} / {MAX_LENGTH}</p>
                )}

                <p className="mt-2 text-xs text-gray-500 text-center leading-relaxed">
                    AI-generated, not medical advice. In an emergency call{" "}
                    <a href="tel:112" className="underline">112</a>, or{" "}
                    <a href="tel:108" className="underline">108</a> for an ambulance.
                </p>

            </div>
        </div>
    )
}

export default ChatInput
