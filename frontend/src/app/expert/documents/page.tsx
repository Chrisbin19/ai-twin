import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import "@fontsource-variable/schibsted-grotesk"
import ConfirmDialog from "../../../components/admin/ConfirmDialog"
import { TrashIcon } from "../../../components/chat/icons"
import { changeVisibility, deleteDocument, listDocuments } from "../../../services/documents"
import type { ExpertDocument, Visibility } from "../../../services/documents"
import Sidebar from "../sidebar/page"

const dateFormat = new Intl.DateTimeFormat(undefined, {
    day: "numeric", month: "short", year: "numeric",
})

const PAGE_SIZE = 10

type Filter = "ALL" | Visibility

const filters: { value: Filter; label: string }[] = [
    { value: "ALL", label: "All" },
    { value: "PUBLIC", label: "Public" },
    { value: "PRIVATE", label: "Private" },
]

// "blood tests" also finds "PUB-13_Preparing_for_Blood_Tests.pdf"
const searchable = (text: string) => text.toLowerCase().replace(/[\s_-]+/g, " ").trim()

const fileType = (name: string) => {
    const dot = name.lastIndexOf(".")
    return dot > 0 ? name.slice(dot + 1, dot + 5).toUpperCase() : "FILE"
}

const pageButton =
    "min-h-10 px-4 rounded-lg border border-line bg-[#fbfdfb] text-[0.9375rem] font-medium cursor-pointer hover:bg-shade disabled:opacity-50 disabled:cursor-default disabled:hover:bg-[#fbfdfb] chat-focus"

function DocumentsPage() {
    const [documents, setDocuments] = useState<ExpertDocument[]>([])
    const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading")
    const [busyIds, setBusyIds] = useState<string[]>([]) 
    const [toDelete, setToDelete] = useState<ExpertDocument | null>(null)
    const [search, setSearch] = useState("")
    const [filter, setFilter] = useState<Filter>("ALL")
    const [page, setPage] = useState(1)
    const listRef = useRef<HTMLUListElement>(null)
    const uploadRef = useRef<HTMLAnchorElement>(null)

    useEffect(() => {
        let ignore = false
        listDocuments()
            .then(list => {
                if (ignore) return
                setDocuments(list)
                setStatus("ready")
            })
            .catch(() => {
                if (!ignore) setStatus("failed")
            })
        return () => { ignore = true }
    }, [])

    const whileBusy = async (id: string, action: () => Promise<void>) => {
        setBusyIds(current => [...current, id])
        try {
            await action()
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Something went wrong")
        } finally {
            setBusyIds(current => current.filter(busyId => busyId !== id))
        }
    }

    const handleVisibility = (document: ExpertDocument, visibility: Visibility, canUndo = true) =>
        whileBusy(document.document_id, async () => {
            const updated = await changeVisibility(document.document_id, visibility)
            setDocuments(current =>
                current.map(item => (item.document_id === updated.document_id ? updated : item))
            )
            toast.success(`${updated.name} is now ${updated.visibility.toLowerCase()}`, {
                action: canUndo
                    ? { label: "Undo", onClick: () => void handleVisibility(updated, document.visibility, false) }
                    : undefined,
            })
        })

    const confirmDelete = () => {
        if (!toDelete) return
        const { document_id, name } = toDelete
        setToDelete(null)
        void whileBusy(document_id, async () => {
            await deleteDocument(document_id)
            uploadRef.current?.focus() // the row, which had the focus, is about to go
            setDocuments(current => current.filter(item => item.document_id !== document_id))
            toast.success(`${name} was deleted`)
        })
    }

    const publicCount = documents.filter(item => item.visibility === "PUBLIC").length
    const counts: Record<Filter, number> = {
        ALL: documents.length,
        PUBLIC: publicCount,
        PRIVATE: documents.length - publicCount,
    }

    const query = searchable(search)
    const shown = documents.filter(item =>
        (filter === "ALL" || item.visibility === filter) && searchable(item.name).includes(query)
    )

    // Deleting or hiding the last document on a page falls back to the page before it
    const pageCount = Math.max(1, Math.ceil(shown.length / PAGE_SIZE))
    const currentPage = Math.min(page, pageCount)
    const start = (currentPage - 1) * PAGE_SIZE
    const onPage = shown.slice(start, start + PAGE_SIZE)

    const goToPage = (next: number) => {
        setPage(next)
        listRef.current?.focus({ preventScroll: true })
        listRef.current?.scrollIntoView({ block: "start" })
    }

    return (
        <div className="flex min-h-screen bg-wall text-ink font-['Schibsted_Grotesk_Variable',sans-serif]">

            <Sidebar />

            <main className="flex-1 min-w-0 px-5 md:px-10 xl:px-14 pt-10 md:pt-12 pb-24">
                <div className="max-w-5xl">

                    <header className="flex flex-wrap items-center justify-between gap-5">
                        <div>
                            <h1 className="text-4xl md:text-[2.75rem] font-bold leading-tight tracking-[-0.03em]">
                                Documents
                            </h1>
                            <p className="mt-2 text-lg text-muted">
                                {documents.length > 0
                                    ? `Your twin answers visitors from ${publicCount} of your ${documents.length} documents.`
                                    : "Your twin answers visitors using your public documents."}
                            </p>
                        </div>
                        <Link
                            ref={uploadRef}
                            to="/expert/upload"
                            className="inline-flex items-center min-h-11 px-5 rounded-md bg-[#cbe3d4] text-ink font-semibold hover:bg-[#bbd8c6] chat-focus"
                        >
                            Upload a document
                        </Link>
                    </header>

                    <div className="mt-8">
                        {status === "loading" && <p className="py-6 text-muted">Loading documents...</p>}
                        {status === "failed" && (
                            <p role="alert" className="py-6 font-semibold text-alert">
                                Couldn't load your documents. Refresh the page to try again.
                            </p>
                        )}
                        {status === "ready" && documents.length === 0 && (
                            <p className="py-6 text-muted">
                                No documents yet. Upload one so your twin can start answering.
                            </p>
                        )}

                        {documents.length > 0 && (
                            <>
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="relative w-full sm:w-80">
                                        <svg
                                            aria-hidden="true"
                                            viewBox="0 0 24 24"
                                            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted pointer-events-none"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.8"
                                            strokeLinecap="round"
                                        >
                                            <circle cx="11" cy="11" r="6.5" />
                                            <path d="M16 16l4.5 4.5" />
                                        </svg>
                                        <input
                                            type="search"
                                            value={search}
                                            onChange={event => { setSearch(event.target.value); setPage(1) }}
                                            aria-label="Search documents"
                                            placeholder="Search documents"
                                            className="w-full min-h-11 pl-11 pr-3 rounded-lg border border-line bg-[#fbfdfb] placeholder:text-muted chat-focus"
                                        />
                                    </div>

                                    <div role="group" aria-label="Filter documents" className="flex gap-1">
                                        {filters.map(({ value, label }) => (
                                            <button
                                                key={value}
                                                type="button"
                                                aria-pressed={filter === value}
                                                onClick={() => { setFilter(value); setPage(1) }}
                                                className={`min-h-10 px-3.5 rounded-full cursor-pointer transition-colors chat-focus ${
                                                    filter === value
                                                        ? "bg-[#cbe3d4] font-semibold"
                                                        : "text-muted hover:bg-shade"
                                                }`}
                                            >
                                                {label} {counts[value]}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <p role="status" className="sr-only">
                                    {shown.length} of {documents.length} documents found, page {currentPage} of {pageCount}
                                </p>

                                {shown.length === 0 ? (
                                    <div className="mt-4 px-5 py-8 rounded-xl border border-line bg-[#fbfdfb] text-center">
                                        <p className="text-muted">No documents match your search.</p>
                                        <button
                                            type="button"
                                            onClick={() => { setSearch(""); setFilter("ALL"); setPage(1) }}
                                            className="mt-2 min-h-11 px-2 font-semibold underline underline-offset-4 cursor-pointer chat-focus"
                                        >
                                            Show all documents
                                        </button>
                                    </div>
                                ) : (
                                    <ul ref={listRef} tabIndex={-1} aria-label="Documents" className="mt-4 scroll-mt-4 outline-none divide-y divide-line rounded-xl border border-line bg-[#fbfdfb]">
                                        {onPage.map(document => {
                                            const isBusy = busyIds.includes(document.document_id)
                                            const isPublic = document.visibility === "PUBLIC"
                                            return (
                                                <li
                                                    key={document.document_id}
                                                    aria-busy={isBusy}
                                                    className="px-4 sm:px-5 py-3 flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-1"
                                                >
                                                    <span
                                                        aria-hidden="true"
                                                        className="w-12 shrink-0 py-1 rounded-md bg-[#dae6f0] text-[#35546d] text-xs font-semibold text-center"
                                                    >
                                                        {fileType(document.name)}
                                                    </span>

                                                    <div className="min-w-0 flex-1 max-sm:basis-[calc(100%-4rem)]">
                                                        <p className="font-semibold leading-snug wrap-anywhere">{document.name}</p>
                                                        <p className="text-sm text-muted">
                                                            Added {dateFormat.format(new Date(document.created_at))}
                                                        </p>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        role="switch"
                                                        aria-checked={isPublic}
                                                        aria-label={`Public: ${document.name}`}
                                                        disabled={isBusy}
                                                        onClick={() => void handleVisibility(document, isPublic ? "PRIVATE" : "PUBLIC")}
                                                        className="max-sm:ml-14 min-h-11 px-2 flex items-center gap-2.5 rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-wait chat-focus"
                                                    >
                                                        <span
                                                            className={`w-9 h-5 p-0.5 rounded-full transition-colors motion-reduce:transition-none ${
                                                                isPublic ? "bg-[#5a9a85]" : "bg-[#82938b]"
                                                            }`}
                                                        >
                                                            <span
                                                                className={`block w-4 h-4 rounded-full bg-white transition-transform motion-reduce:transition-none ${
                                                                    isPublic ? "translate-x-4" : ""
                                                                }`}
                                                            />
                                                        </span>
                                                        <span className={`w-14 text-left text-[0.9375rem] ${isPublic ? "" : "text-muted"}`}>
                                                            {isPublic ? "Public" : "Private"}
                                                        </span>
                                                    </button>

                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() => setToDelete(document)}
                                                        aria-label={`Delete ${document.name}`}
                                                        title="Delete"
                                                        className="max-sm:ml-auto w-11 h-11 shrink-0 rounded-lg flex items-center justify-center text-muted cursor-pointer hover:bg-shade hover:text-alert disabled:opacity-50 disabled:cursor-wait chat-focus"
                                                    >
                                                        <TrashIcon className="w-5 h-5" />
                                                    </button>
                                                </li>
                                            )
                                        })}
                                    </ul>
                                )}

                                {pageCount > 1 && (
                                    <nav aria-label="Document pages" className="mt-4 flex flex-wrap items-center justify-between gap-3">
                                        <p className="text-[0.9375rem] text-muted">
                                            Showing {start + 1} to {start + onPage.length} of {shown.length}
                                        </p>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                disabled={currentPage === 1}
                                                onClick={() => goToPage(currentPage - 1)}
                                                className={pageButton}
                                            >
                                                Previous
                                            </button>
                                            <span className="px-2 text-[0.9375rem] whitespace-nowrap">
                                                Page {currentPage} of {pageCount}
                                            </span>
                                            <button
                                                type="button"
                                                disabled={currentPage === pageCount}
                                                onClick={() => goToPage(currentPage + 1)}
                                                className={pageButton}
                                            >
                                                Next
                                            </button>
                                        </div>
                                    </nav>
                                )}

                                <p className="mt-4 text-sm text-muted">
                                    Private documents are never used to answer visitors.
                                </p>
                            </>
                        )}
                    </div>

                </div>
            </main>

            {toDelete && (
                <ConfirmDialog
                    title="Delete this document?"
                    cancelLabel="Keep document"
                    confirmLabel="Delete document"
                    isDestructive
                    onCancel={() => setToDelete(null)}
                    onConfirm={confirmDelete}
                >
                    <p className="wrap-anywhere">
                        {toDelete.name} will be removed, and your twin will stop using it. This can't be undone.
                    </p>
                </ConfirmDialog>
            )}

        </div>
    )
}

export default DocumentsPage