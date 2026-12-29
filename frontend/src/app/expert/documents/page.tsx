// Save as: src/app/expert/documents/page.tsx
import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import "@fontsource-variable/schibsted-grotesk"
import ConfirmDialog from "../../../components/admin/ConfirmDialog"
import VisibilitySwitch from "../../../components/documents/VisibilitySwitch"
import { changeVisibility, deleteDocument, listDocuments } from "../../../services/documents"
import type { ExpertDocument, Visibility } from "../../../services/documents"
import Sidebar from "../sidebar/page"

const dateFormat = new Intl.DateTimeFormat(undefined, {
    day: "numeric", month: "short", year: "numeric",
})

function DocumentsPage() {
    const [documents, setDocuments] = useState<ExpertDocument[]>([])
    const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading")
    const [busyIds, setBusyIds] = useState<string[]>([]) // being changed or deleted right now
    const [toDelete, setToDelete] = useState<ExpertDocument | null>(null)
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

    return (
        <div className="flex min-h-screen bg-wall text-ink font-['Schibsted_Grotesk_Variable',sans-serif]">

            <Sidebar />

            <main className="flex-1 min-w-0 px-5 md:px-10 xl:px-14 pt-10 md:pt-12 pb-24">
                <div className="max-w-5xl">

                    <header className="flex flex-wrap items-end justify-between gap-5">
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
                            className="inline-flex items-center min-h-12 px-6 rounded bg-pine text-white font-semibold hover:bg-pine-deep chat-focus"
                        >
                            Upload a document
                        </Link>
                    </header>

                    <div className="mt-10 border-t border-line-strong">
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
                                <ul aria-label="Documents" className="divide-y divide-line border-b border-line">
                                    {documents.map(document => {
                                        const isBusy = busyIds.includes(document.document_id)
                                        return (
                                            <li
                                                key={document.document_id}
                                                aria-busy={isBusy}
                                                className="py-4 grid grid-cols-[1fr_auto] lg:grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-8 gap-y-3"
                                            >
                                                <div className="min-w-0 max-lg:col-span-2">
                                                    <p className="font-semibold wrap-anywhere">{document.name}</p>
                                                    <p className="text-[0.9375rem] text-muted">
                                                        Added {dateFormat.format(new Date(document.created_at))}
                                                    </p>
                                                </div>
                                                <VisibilitySwitch
                                                    documentName={document.name}
                                                    visibility={document.visibility}
                                                    disabled={isBusy}
                                                    onChange={visibility => void handleVisibility(document, visibility)}
                                                />
                                                <button
                                                    type="button"
                                                    disabled={isBusy}
                                                    onClick={() => setToDelete(document)}
                                                    aria-label={`Delete ${document.name}`}
                                                    className="justify-self-end min-h-11 px-1 rounded-sm underline underline-offset-4 decoration-line-strong cursor-pointer hover:text-alert hover:decoration-alert disabled:opacity-50 disabled:cursor-wait chat-focus"
                                                >
                                                    Delete
                                                </button>
                                            </li>
                                        )
                                    })}
                                </ul>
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
