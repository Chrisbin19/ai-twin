import { useRef, useState } from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import "@fontsource-variable/schibsted-grotesk"
import { useAuth } from "../../../auth/AuthContext"
import AccountMenu from "../../../components/account/AccountMenu"
import ConfirmDialog from "../../../components/admin/ConfirmDialog"
import RoleSwitch from "../../../components/admin/RoleSwitch"
import Logo from "../../../components/brand/Logo"
import { useUsers } from "../../../hooks/useUsers"
import { changeRole, removeUser } from "../../../services/users"
import type { AssignableRole, ManagedUser } from "../../../types/user"

const filters = [
    { value: "all", label: "Everyone" },
    { value: "visitor", label: "Visitors" },
    { value: "expert", label: "Experts" },
] as const

type Filter = (typeof filters)[number]["value"]

/** A change that waits for the admin to confirm it. */
type Pending = { action: "remove" | "demote"; person: ManagedUser }

const dateFormat = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" })

const count = (amount: number, noun: string) => `${amount} ${noun}${amount === 1 ? "" : "s"}`

/** What this person holds as an expert, such as "3 documents, 1 open chat". */
function workload(person: ManagedUser) {
    return [
        person.document_count > 0 && count(person.document_count, "document"),
        person.open_chat_count > 0 && count(person.open_chat_count, "open chat"),
    ].filter(Boolean).join(", ")
}

function ManageUsers() {
    const { user: me } = useAuth()
    const { users, status, refresh } = useUsers()
    const [search, setSearch] = useState("")
    const [filter, setFilter] = useState<Filter>("all")
    const [pending, setPending] = useState<Pending | null>(null)
    const [busyId, setBusyId] = useState<string | null>(null)
    const searchRef = useRef<HTMLInputElement>(null)

    const words = search.trim().toLowerCase()
    const found = users.filter(person => person.username.includes(words) || person.email.includes(words))
    const inFilter = (value: Filter) => found.filter(person => value === "all" || person.role === value)
    const shown = inFilter(filter)

    const saveRole = async (person: ManagedUser, role: AssignableRole, canUndo = true) => {
        setBusyId(person.user_id)
        try {
            await changeRole(person.user_id, role)
            toast.success(`${person.username} is now ${role === "expert" ? "an expert" : "a visitor"}`, {
                // handing over open chats can't be undone, so Undo is only offered for a new expert
                action: canUndo && role === "expert"
                    ? { label: "Undo", onClick: () => void saveRole(person, "visitor", false) }
                    : undefined,
            })
        } catch (error) {
            toast.error((error as Error).message)
        }
        await refresh()
        setBusyId(null)
    }

    const handleRoleChange = (person: ManagedUser, role: AssignableRole) => {
        if (role === "visitor" && person.open_chat_count > 0) setPending({ action: "demote", person })
        else void saveRole(person, role)
    }

    const handleRemove = async (person: ManagedUser) => {
        setBusyId(person.user_id)
        try {
            await removeUser(person.user_id)
            toast.success(`${person.username} was removed`)
            searchRef.current?.focus() // their row, which had the focus, is about to go
        } catch (error) {
            toast.error((error as Error).message)
        }
        await refresh()
        setBusyId(null)
    }

    const confirmPending = () => {
        if (!pending) return
        setPending(null)
        if (pending.action === "remove") void handleRemove(pending.person)
        else void saveRole(pending.person, "visitor")
    }

    return (
        <div className="min-h-screen bg-wall text-ink font-['Schibsted_Grotesk_Variable',sans-serif]">

            <header className="sticky top-0 z-30 bg-wall border-b border-line">
                <div className="max-w-6xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-4">
                    <Link to="/" className="inline-flex shrink-0 rounded chat-focus">
                        <Logo />
                    </Link>
                    <AccountMenu place="header" />
                </div>
            </header>

            <main className="max-w-6xl mx-auto px-5 md:px-8 pt-10 md:pt-12 pb-24">

                <h1 className="text-4xl md:text-[2.75rem] font-bold leading-tight tracking-[-0.03em]">
                    Manage users
                </h1>
                <p className="mt-2 max-w-[62ch] text-lg text-muted">
                    Everyone who signs up is a visitor. Experts can also upload documents,
                    get answers from private ones, and reply to visitors.
                </p>

                {/* Search and filter */}
                <div className="mt-10 pb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-5 border-b border-line-strong">
                    <div className="w-full sm:w-80">
                        <label htmlFor="user-search" className="block mb-2 font-semibold">
                            Find a user
                        </label>
                        <input
                            ref={searchRef}
                            id="user-search"
                            type="search"
                            autoComplete="off"
                            placeholder="Name or email"
                            value={search}
                            onChange={event => setSearch(event.target.value)}
                            className="w-full h-11 px-3.5 text-base rounded border border-line-strong bg-white placeholder:text-muted outline-none focus:border-pine focus:ring-1 focus:ring-pine"
                        />
                    </div>

                    <div role="group" aria-label="Show" className="flex gap-1 max-sm:-mx-3">
                        {filters.map(({ value, label }) => (
                            <button
                                key={value}
                                type="button"
                                aria-pressed={filter === value}
                                onClick={() => setFilter(value)}
                                className={`min-h-11 px-3 rounded whitespace-nowrap cursor-pointer chat-focus ${
                                    filter === value ? "bg-shade font-semibold" : "text-muted hover:bg-shade/60"
                                }`}
                            >
                                {label}
                                {status !== "loading" && <span className="ml-1.5 tabular-nums">{inFilter(value).length}</span>}
                            </button>
                        ))}
                    </div>
                </div>

                {status === "failed" && (
                    <div role="alert" className="py-5 flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-line">
                        <p className="text-alert font-semibold">
                            {users.length > 0 ? "Couldn't update the list, so it may be out of date." : "Couldn't load the users."}
                        </p>
                        <button type="button" onClick={() => void refresh()} className="min-h-11 rounded-sm underline underline-offset-4 cursor-pointer chat-focus">
                            Try again
                        </button>
                    </div>
                )}

                {status === "loading" && <p className="py-6 text-muted">Loading users...</p>}

                {status === "ready" && shown.length === 0 && (
                    <p className="py-6 text-muted">
                        {words
                            ? `No ${filter === "all" ? "user" : filter} matches "${search.trim()}". Check the spelling or try their email.`
                            : filter === "expert"
                                ? "There are no experts yet. Find a visitor and switch them to Expert."
                                : "There are no visitors. New accounts will show here."}
                    </p>
                )}

                <ul aria-label="Users" className="divide-y divide-line">
                    {shown.map(person => {
                        const isBusy = busyId === person.user_id
                        return (
                            <li
                                key={person.user_id}
                                className="py-4 grid grid-cols-[1fr_auto] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_12rem_5rem] items-center gap-x-6 gap-y-3"
                            >
                                <div className="min-w-0 max-lg:col-span-2">
                                    <p className="font-semibold wrap-anywhere">{person.username}</p>
                                    <p className="text-muted wrap-anywhere">{person.email}</p>
                                </div>

                                <div className="text-[0.9375rem] text-muted max-lg:col-span-2">
                                    <p>Joined {dateFormat.format(new Date(person.created_at))}</p>
                                    {workload(person) && <p>{workload(person)}</p>}
                                </div>

                                {person.role === "admin" ? (
                                    <p className="min-h-11 flex items-center font-semibold max-lg:col-span-2 lg:col-span-2">
                                        {person.user_id === me?.user_id ? "Admin (you)" : "Admin"}
                                    </p>
                                ) : (
                                    <>
                                        <RoleSwitch
                                            username={person.username}
                                            role={person.role}
                                            disabled={isBusy}
                                            onChange={role => handleRoleChange(person, role)}
                                        />
                                        <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => setPending({ action: "remove", person })}
                                            aria-label={`Remove ${person.username}`}
                                            className="justify-self-end min-h-11 px-1 rounded-sm underline underline-offset-4 decoration-line-strong cursor-pointer hover:text-alert hover:decoration-alert disabled:opacity-50 disabled:cursor-wait chat-focus"
                                        >
                                            Remove
                                        </button>
                                    </>
                                )}
                            </li>
                        )
                    })}
                </ul>
            </main>

            {pending?.action === "demote" && (
                <ConfirmDialog
                    title={`Make ${pending.person.username} a visitor?`}
                    cancelLabel="Keep as expert"
                    confirmLabel="Make visitor"
                    onCancel={() => setPending(null)}
                    onConfirm={confirmPending}
                >
                    <p>
                        Their {count(pending.person.open_chat_count, "open chat")} with visitors will move to
                        other experts, and won't move back if you change your mind.
                    </p>
                    {pending.person.document_count > 0 && <p>The documents they uploaded stay in use.</p>}
                </ConfirmDialog>
            )}

            {pending?.action === "remove" && (
                <ConfirmDialog
                    title={`Remove ${pending.person.username}?`}
                    cancelLabel="Keep user"
                    confirmLabel="Remove user"
                    isDestructive
                    onCancel={() => setPending(null)}
                    onConfirm={confirmPending}
                >
                    <p>This can't be undone. It deletes:</p>
                    <ul className="pl-5 list-disc">
                        <li>their account and their own chats</li>
                        {pending.person.document_count > 0 && (
                            <li>{count(pending.person.document_count, "document")} they uploaded for AI Twin</li>
                        )}
                        {pending.person.closed_chat_count > 0 && (
                            <li>{count(pending.person.closed_chat_count, "closed chat")} with visitors, who lose them too</li>
                        )}
                    </ul>
                    {pending.person.open_chat_count > 0 && (
                        <p>Their {count(pending.person.open_chat_count, "open chat")} with visitors will move to other experts.</p>
                    )}
                    {pending.person.role === "expert" && pending.person.document_count > 0 && (
                        <p>To keep the documents, make them a visitor instead.</p>
                    )}
                </ConfirmDialog>
            )}

        </div>
    )
}

export default ManageUsers
