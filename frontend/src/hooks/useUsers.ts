import { useCallback, useEffect, useState } from "react"
import { listUsers } from "../services/users"
import type { ManagedUser } from "../types/user"

/** Everyone with an account, for the admin's page. */
export function useUsers() {
    const [users, setUsers] = useState<ManagedUser[]>([])
    const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading")

    const refresh = useCallback(
        () =>
            listUsers()
                .then(latest => {
                    setUsers(latest)
                    setStatus("ready")
                })
                .catch(() => setStatus("failed")),
        []
    )

    useEffect(() => {
        void refresh()
    }, [refresh])

    return { users, status, refresh }
}
