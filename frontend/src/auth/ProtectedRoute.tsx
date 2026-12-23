import { Navigate, Outlet } from "react-router-dom"
import { useAuth } from "./AuthContext"
import type { User } from "./AuthContext"

export default function ProtectedRoute({ role }: { role?: User["role"] }) {
    const { user, loading } = useAuth()

    if (loading) return <p>Loading...</p>
    if (!user) return <Navigate to="/login" replace />
    if (role && user.role !== role) return <p>This page is not available.</p>

    return <Outlet />
}