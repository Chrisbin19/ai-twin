import { useCallback, useEffect, useRef, useState } from "react"

const NEAR_BOTTOM_PX = 24

/** Keep a scroll area at the bottom as it grows, unless the visitor has scrolled up. */
export function useStickToBottom(enabled: boolean) {
    const scrollRef = useRef<HTMLDivElement>(null)
    const contentRef = useRef<HTMLDivElement>(null)
    const sticking = useRef(true)
    const [isAtBottom, setIsAtBottom] = useState(true)

    const scrollToBottom = useCallback(() => {
        const area = scrollRef.current
        if (!area) return
        sticking.current = true
        setIsAtBottom(true)
        area.scrollTop = area.scrollHeight
    }, [])

    useEffect(() => {
        const area = scrollRef.current
        const content = contentRef.current
        if (!area || !content) return
        if (!enabled) {
            area.scrollTop = 0
            return
        }

        let lastTop = area.scrollTop
        const onScroll = () => {
            const distance = area.scrollHeight - area.scrollTop - area.clientHeight
            // new text can also put us far from the bottom, so only moving up counts as leaving it
            if (distance <= NEAR_BOTTOM_PX) sticking.current = true
            else if (area.scrollTop < lastTop) sticking.current = false
            lastTop = area.scrollTop
            setIsAtBottom(sticking.current)
        }
        // runs when a message grows and when the input box or phone keyboard changes the height
        const observer = new ResizeObserver(() => {
            if (sticking.current) area.scrollTop = area.scrollHeight
        })

        area.addEventListener("scroll", onScroll, { passive: true })
        observer.observe(area)
        observer.observe(content)
        return () => {
            area.removeEventListener("scroll", onScroll)
            observer.disconnect()
        }
    }, [enabled])

    return { scrollRef, contentRef, isAtBottom: isAtBottom || !enabled, scrollToBottom }
}
