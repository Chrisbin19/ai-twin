let refreshing: Promise<boolean> | null = null

// Everyone shares one refresh call, because each refresh token works only once
function refreshOnce() {
    refreshing ??= fetch("/auth/refresh", { method: "POST", credentials: "include" })
        .then(res => res.ok)
        .catch(() => false)
        .finally(() => { refreshing = null })
    return refreshing
}

export async function apiFetch(url: string, options: RequestInit = {}) {
    const send = () => fetch(url, { ...options, credentials: "include" })

    const response = await send()
    if (response.status !== 401) return response

    return (await refreshOnce()) ? send() : response
}