import { Navigate } from "react-router-dom"
import { useAuth } from "./AuthContext"
import Dashboard from "../app/dashboard/page"

export default function HomeRoute() {
    const { user, loading } = useAuth()

    if (loading) return <p>Loading...</p>
    if (!user) return <Navigate to="/login" replace />
    if (user.role === "expert") return <Navigate to="/expert/dashboard" replace />

    if (user.role === "admin") return <Navigate to="/admin/users" replace />

    return <Dashboard />
}