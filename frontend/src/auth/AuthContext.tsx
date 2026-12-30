import { useEffect, useState } from "react"
import type { ReactNode } from "react"
import { apiFetch } from "./api"
import { AuthContext } from "./useAuth"
import type { User } from "./useAuth"

const API = ""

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
