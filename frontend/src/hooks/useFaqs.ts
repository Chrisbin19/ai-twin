// Save as: src/hooks/useFaqs.ts
import { useEffect, useRef, useState } from "react"
import { listFaqs } from "../services/faqs"
import type { Faq } from "../services/faqs"

const REFRESH_MS = 10_000

/** The expert's FAQs. Checks again every few seconds, because drafts are written in the background. */
export function useFaqs() {
    const [faqs, setFaqs] = useState<Faq[]>([])
    const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading")
    const changes = useRef(0) // how many times the expert changed something

    useEffect(() => {
        const refresh = () => {
            const before = changes.current
            listFaqs()
                .then(list => {
                    // a list requested before a change is out of date, so skip it
                    if (before === changes.current) setFaqs(list)
                    setStatus("ready")
                })
                // keep showing the last list if only a later refresh fails
                .catch(() => setStatus(current => (current === "ready" ? current : "failed")))
        }

        refresh()
        const timer = setInterval(() => {
            if (!document.hidden) refresh()
        }, REFRESH_MS)
        return () => clearInterval(timer)
    }, [])

    const replace = (faq: Faq) => {
        changes.current += 1
        setFaqs(current => current.map(item => (item.faq_id === faq.faq_id ? faq : item)))
    }

    const remove = (faqId: string) => {
        changes.current += 1
        setFaqs(current => current.filter(item => item.faq_id !== faqId))
    }

    return { faqs, status, replace, remove }
}
