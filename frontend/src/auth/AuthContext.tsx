import { createContext, useContext, useEffect, useState } from "react"
import type { ReactNode } from "react"
import { apiFetch } from "./api"

const API = ""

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

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        apiFetch("/auth/me")
            .then(res => (res.ok ? res.json() : null))
            .then(setUser)
            .catch(() => setUser(null))
            .finally(() => setLoading(false))
    }, [])

    const logout = async () => {
        const res = await fetch(`${API}/auth/logout`, {
            method: "POST",
            credentials: "include",
        })
        if (res.ok) setUser(null)
    }

    return (
        <AuthContext.Provider value={{ user, loading, setUser, logout }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const value = useContext(AuthContext)
    if (!value) throw new Error("useAuth must be used inside AuthProvider")
    return value
}