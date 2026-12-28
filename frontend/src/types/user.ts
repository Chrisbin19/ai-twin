import type { User } from "../auth/AuthContext"

/** The roles an admin can give. Admins themselves are made with a script on the server. */
export type AssignableRole = "visitor" | "expert"

/** One person in the admin's list. The counts tell what changing or removing them affects. */
export type ManagedUser = User & {
    created_at: string
    document_count: number
    open_chat_count: number
    closed_chat_count: number
}
