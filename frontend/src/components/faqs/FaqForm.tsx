// Save as: src/components/faqs/FaqForm.tsx
import { useId, useState } from "react"
import type { FormEvent } from "react"
import { MAX_ANSWER, MAX_QUESTION } from "../../services/faqs"
import type { Faq, FaqText } from "../../services/faqs"

type Props = {
    faq: Faq
    submitLabel: string
    otherLabel: string
    isBusy: boolean
    onSubmit: (text: FaqText) => void
    onOther: () => void
}

const field =
    "mt-1.5 block w-full px-4 py-2.5 rounded border border-line-strong bg-white leading-relaxed chat-focus"

/** Editable question and answer. Keeps the expert's changes while the list refreshes. */
function FaqForm({ faq, submitLabel, otherLabel, isBusy, onSubmit, onOther }: Props) {
    const [question, setQuestion] = useState(faq.question)
    const [answer, setAnswer] = useState(faq.answer)
    const id = useId()

    const isComplete = question.trim() !== "" && answer.trim() !== ""

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault()
        if (isComplete && !isBusy) onSubmit({ question: question.trim(), answer: answer.trim() })
    }

    return (
        <form onSubmit={handleSubmit} aria-busy={isBusy}>
            <label htmlFor={`${id}-question`} className="font-semibold">Question</label>
            <textarea
                id={`${id}-question`}
                rows={2}
                maxLength={MAX_QUESTION}
                value={question}
                readOnly={isBusy}
                onChange={event => setQuestion(event.target.value)}
                className={field}
            />
            <label htmlFor={`${id}-answer`} className="mt-4 block font-semibold">Answer</label>
            <textarea
                id={`${id}-answer`}
                rows={4}
                maxLength={MAX_ANSWER}
                value={answer}
                readOnly={isBusy}
                onChange={event => setAnswer(event.target.value)}
                className={field}
            />
            <div className="mt-4 flex flex-wrap gap-3">
                <button
                    type="submit"
                    disabled={!isComplete || isBusy}
                    className="min-h-11 px-5 rounded bg-pine text-white font-semibold cursor-pointer hover:bg-pine-deep disabled:opacity-50 disabled:cursor-default chat-focus"
                >
                    {submitLabel}
                </button>
                <button
                    type="button"
                    disabled={isBusy}
                    onClick={onOther}
                    className="min-h-11 px-5 rounded border border-line-strong font-semibold cursor-pointer hover:bg-shade disabled:opacity-50 disabled:cursor-default chat-focus"
                >
                    {otherLabel}
                </button>
            </div>
        </form>
    )
}

export default FaqForm
