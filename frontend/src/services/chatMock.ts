/**
 * Sample replies for building the chat page without the LLM server.
 * The keyword checks below only pick a sample. The real category comes from the LLM.
 *
 * Type these to see each state:
 *   hi                     greeting
 *   I have chest pain      emergency
 *   How much is a visit?   needs_expert
 *   Recommend a laptop     out_of_scope
 *   /slow                  long wait before the first word
 *   /hang                  no reply, so it times out
 *   /fail                  fails, then works on every second try
 * Open /chat/missing to see the "not available" page.
 */
import type { Category, ChatEvent } from "../types/chat"

type Sample = { match: RegExp; category: Category; text: string }

const SAMPLES: Sample[] = [
    {
        match: /chest pain|breath|collapsed|unconscious|bleeding|end my life/i,
        category: "emergency",
        text: "Please don't wait for an appointment. Call now, and stay with someone if you can.",
    },
    {
        match: /^(hi|hello|hey|good (morning|evening)|thanks|thank you)\b/i,
        category: "greeting",
        text: "Hello! You can ask me about clinic hours, appointments or general health information.",
    },
    {
        match: /fee|cost|price|how much/i,
        category: "needs_expert",
        text: "I don't have information about consultation fees.",
    },
    {
        match: /laptop|movie|cricket|python|joke/i,
        category: "out_of_scope",
        text: "I can only help with questions about the clinic and general health information.",
    },
    {
        match: /book|cancel|appointment/i,
        category: "answered",
        text: "You can book by phone, WhatsApp or email.\n\nIf your plans change, please cancel or reschedule at least 4 hours before your appointment. Rescheduling is free.",
    },
    {
        match: /bring|first visit/i,
        category: "answered",
        text: "Please bring your recent test reports and a list of the medicines and supplements you take, including doses.\n\nA first appointment is about 30 minutes, so it also helps to write down your questions beforehand.",
    },
    {
        match: /blood test|fasting/i,
        category: "answered",
        text: "Samples are collected Monday to Saturday, 7:30 AM to 11:00 AM. You don't need an appointment, but please bring the doctor's test request.\n\nPlease check with the clinic how long to fast, and don't stop any regular medicine unless your doctor has told you to.",
    },
]

const DEFAULT_SAMPLE = {
    category: "answered" as Category,
    text: "The clinic is open Monday to Saturday, 9:00 AM to 1:00 PM and 5:00 PM to 8:00 PM. It is closed on Sundays and public holidays.",
}

let failCount = 0

export async function mockChatExists(expertId: string, signal: AbortSignal): Promise<boolean> {
    await wait(400, signal)
    return expertId !== "missing"
}

export async function* mockStreamReply(
    question: string,
    signal: AbortSignal
): AsyncGenerator<ChatEvent> {
    await wait(question === "/slow" ? 8000 : question === "/hang" ? 60000 : 900, signal)
    if (question === "/fail" && failCount++ % 2 === 0) throw new Error("Sample failure")

    const sample = SAMPLES.find(item => item.match.test(question)) ?? DEFAULT_SAMPLE
    yield { type: "category", category: sample.category }

    for (const piece of sample.text.match(/\S+\s*/g) ?? []) {
        await wait(45, signal)
        yield { type: "text", text: piece }
    }
    yield { type: "done" }
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
        if (signal.aborted) return reject(signal.reason)

        const onAbort = () => {
            clearTimeout(timer)
            reject(signal.reason)
        }
        const timer = setTimeout(() => {
            signal.removeEventListener("abort", onAbort)
            resolve()
        }, ms)
        signal.addEventListener("abort", onAbort, { once: true })
    })
}
