import { createContext, useContext } from "react"

export type User = {
    user_id: string
    username: string
    email: string
    role: "expert" | "admin" | "visitor"
}

type AuthValue = {
    user: User | null
    loading: boolean
    setUser: (user: User | null) => void
    logout: () => Promise<void>
}

export const AuthContext = createContext<AuthValue | null>(null)

export function useAuth() {
    const value = useContext(AuthContext)
    if (!value) throw new Error("useAuth must be used inside AuthProvider")
    return value
}
