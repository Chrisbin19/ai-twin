// Save as: src/services/documents.ts
import { apiFetch } from "../auth/api"

export type Visibility = "PUBLIC" | "PRIVATE"

export type ExpertDocument = {
    document_id: string
    name: string
    visibility: Visibility
    created_at: string
}

async function request(url: string, options?: RequestInit) {
    const response = await apiFetch(url, options)
    if (!response.ok) {
        const data = await response.json().catch(() => null)
        throw new Error(typeof data?.detail === "string" ? data.detail : "Something went wrong")
    }
    return response.status === 204 ? null : response.json()
}

export function listDocuments(): Promise<ExpertDocument[]> {
    return request("/documents")
}

export function changeVisibility(documentId: string, visibility: Visibility): Promise<ExpertDocument> {
    return request(`/documents/${documentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visibility }),
    })
}

export async function deleteDocument(documentId: string): Promise<void> {
    await request(`/documents/${documentId}`, { method: "DELETE" })
}