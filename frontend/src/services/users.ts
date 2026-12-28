import { apiFetch } from "../auth/api"
import type { AssignableRole, ManagedUser } from "../types/user"

const BASE = "/users"

/** Every user, newest first. */
export async function listUsers(): Promise<ManagedUser[]> {
    return (await request(BASE)).json()
}

export async function changeRole(userId: string, role: AssignableRole): Promise<void> {
    await request(`${BASE}/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
    })
}

export async function removeUser(userId: string): Promise<void> {
    await request(`${BASE}/${userId}`, { method: "DELETE" })
}

/** Throws an Error whose message can be shown to the admin. */
async function request(url: string, options?: RequestInit) {
    const response = await apiFetch(url, options).catch(() => {
        throw new Error("Can't reach the server. Please try again.")
    })
    if (!response.ok) {
        const data = await response.json().catch(() => null)
        throw new Error(typeof data?.detail === "string" ? data.detail : "Something went wrong. Please try again.")
    }
    return response
}
