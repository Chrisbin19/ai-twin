// Save as: src/services/faqs.ts
import { apiFetch } from "../auth/api"

export type Faq = {
    faq_id: string
    conversation_id: string | null // null if the chat it came from was deleted
    question: string
    answer: string
    status: "PENDING" | "APPROVED"
    created_at: string
    updated_at: string
}

export type FaqText = { question: string; answer: string }

// the same limits as the backend
export const MAX_QUESTION = 300
export const MAX_ANSWER = 1500

async function request(url: string, method = "GET", body?: FaqText) {
    const response = await apiFetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
    })
    if (!response.ok) {
        const data = await response.json().catch(() => null)
        throw new Error(typeof data?.detail === "string" ? data.detail : "Something went wrong")
    }
    return response.status === 204 ? null : response.json()
}

/** The expert's pending and approved FAQs, newest first. */
export function listFaqs(): Promise<Faq[]> {
    return request("/faqs")
}

export function editFaq(faqId: string, text: FaqText): Promise<Faq> {
    return request(`/faqs/${faqId}`, "PUT", text)
}

/** Save the reviewed text and let the twin use it. */
export function approveFaq(faqId: string, text: FaqText): Promise<Faq> {
    return request(`/faqs/${faqId}/approve`, "POST", text)
}

export async function rejectFaq(faqId: string): Promise<void> {
    await request(`/faqs/${faqId}/reject`, "POST")
}

export async function deleteFaq(faqId: string): Promise<void> {
    await request(`/faqs/${faqId}`, "DELETE")
}
