// Save as: src/components/chat/expertChatContext.ts
import { createContext } from "react"

/** Lets a reply send its question to an expert, and open the chat that starts. */
export const ExpertChatContext = createContext<{
    ask: (replyId: string, messageId: number) => Promise<void>
    open: (chatId: string) => void
} | null>(null)