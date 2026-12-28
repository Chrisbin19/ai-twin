// Save as: src/app/expert/documents/page.tsx
import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import "@fontsource-variable/schibsted-grotesk"
import { changeVisibility, deleteDocument, listDocuments } from "../../../services/documents"
import type { ExpertDocument, Visibility } from "../../../services/documents"
import Sidebar from "../sidebar/page"

const focus =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#251447]"

const columns = "md:grid md:grid-cols-[minmax(0,1fr)_9rem_8rem_4rem] md:gap-x-6"

const dateFormat = new Intl.DateTimeFormat(undefined, {
    day: "numeric", month: "short", year: "numeric",
})

function DocumentsPage() {
    const [documents, setDocuments] = useState<ExpertDocument[]>([])
    const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading")
    const [busyIds, setBusyIds] = useState<string[]>([]) // being changed or deleted right now
    const [toDelete, setToDelete] = useState<ExpertDocument | null>(null)
    const confirmRef = useRef<HTMLDialogElement>(null)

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

    const handleVisibility = (document: ExpertDocument, visibility: Visibility) =>
        whileBusy(document.document_id, async () => {
            const updated = await changeVisibility(document.document_id, visibility)
            setDocuments(current =>
                current.map(item => (item.document_id === updated.document_id ? updated : item))
            )
            toast.success(`${updated.name} is now ${updated.visibility.toLowerCase()}`)
        })

    const askToDelete = (document: ExpertDocument) => {
        setToDelete(document)
        confirmRef.current?.showModal()
    }

    const confirmDelete = () => {
        confirmRef.current?.close()
        if (!toDelete) return
        const { document_id, name } = toDelete
        void whileBusy(document_id, async () => {
            await deleteDocument(document_id)
            setDocuments(current => current.filter(item => item.document_id !== document_id))
            toast.success(`${name} was deleted`)
        })
    }

    const publicCount = documents.filter(item => item.visibility === "PUBLIC").length

    return (
        <div className="flex min-h-screen bg-white text-[#251447] font-['Schibsted_Grotesk_Variable',sans-serif]">

            <Sidebar />

            <main className="flex-1 min-w-0 px-5 md:px-10 xl:px-14 pt-10 md:pt-12 pb-24">
                <div className="max-w-7xl">

                    <header className="flex flex-wrap items-end justify-between gap-5">
                        <div>
                            <h1 className="text-4xl md:text-[2.75rem] font-bold leading-tight tracking-[-0.03em]">
                                Documents
                            </h1>
                            <p className="mt-2 text-lg text-[#5a5069]">
                                {status === "ready" && documents.length > 0
                                    ? `Your twin answers visitors from ${publicCount} of your ${documents.length} documents.`
                                    : "Your twin answers visitors using your public documents."}
                            </p>
                        </div>
                        <Link
                            to="/expert/upload"
                            className={`inline-flex items-center min-h-12 px-6 rounded bg-[#251447] text-white font-semibold hover:bg-[#3b2468] ${focus}`}
                        >
                            Upload a document
                        </Link>
                    </header>

                    <div className="mt-10">
                        {status === "loading" && <p className="text-[#5a5069]">Loading...</p>}
                        {status === "failed" && (
                            <p className="text-[#b3261e]">Couldn't load your documents. Refresh the page to try again.</p>
                        )}
                        {status === "ready" && documents.length === 0 && (
                            <p className="py-10 px-6 bg-[#eceaf1] text-center">
                                No documents yet. Upload one so your twin can start answering.
                            </p>
                        )}

                        {documents.length > 0 && (
                            <>
                                <div aria-hidden="true" className={`hidden ${columns} pb-3 border-b border-[#dcd9e3] text-sm text-[#5a5069]`}>
                                    <span>Name</span>
                                    <span>Visibility</span>
                                    <span>Added</span>
                                </div>
                                <ul className="max-md:border-t border-[#dcd9e3]">
                                    {documents.map(document => {
                                        const isBusy = busyIds.includes(document.document_id)
                                        return (
                                            <li
                                                key={document.document_id}
                                                aria-busy={isBusy}
                                                className={`py-4 border-b border-[#dcd9e3] ${columns} md:items-center ${isBusy ? "opacity-60" : ""}`}
                                            >
                                                <p className="font-semibold wrap-anywhere">{document.name}</p>
                                                <div className="mt-3 md:mt-0 flex items-center gap-4 md:contents">
                                                    <select
                                                        value={document.visibility}
                                                        disabled={isBusy}
                                                        onChange={event => handleVisibility(document, event.target.value as Visibility)}
                                                        aria-label={`Visibility of ${document.name}`}
                                                        className={`h-11 px-3 rounded border border-[#8b839a] cursor-pointer disabled:cursor-wait ${focus} ${
                                                            document.visibility === "PUBLIC" ? "bg-white" : "bg-[#eceaf1]"
                                                        }`}
                                                    >
                                                        <option value="PUBLIC">Public</option>
                                                        <option value="PRIVATE">Private</option>
                                                    </select>
                                                    <span className="text-[#5a5069]">
                                                        {dateFormat.format(new Date(document.created_at))}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() => askToDelete(document)}
                                                        aria-label={`Delete ${document.name}`}
                                                        className={`max-md:ml-auto min-h-11 text-[#b3261e] underline underline-offset-4 cursor-pointer disabled:cursor-wait ${focus}`}
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </li>
                                        )
                                    })}
                                </ul>
                                <p className="mt-4 text-sm text-[#5a5069]">
                                    Private documents are never used to answer visitors.
                                </p>
                            </>
                        )}
                    </div>

                </div>
            </main>

            <dialog
                ref={confirmRef}
                aria-labelledby="delete-document-title"
                className="m-auto w-[calc(100%-2rem)] max-w-sm p-6 rounded-lg bg-white text-[#251447] backdrop:bg-black/40"
            >
                <h2 id="delete-document-title" className="text-lg font-bold">Delete this document?</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#5a5069] wrap-anywhere">
                    {toDelete?.name} will be removed, and your twin will stop using it. This can't be undone.
                </p>
                <div className="mt-6 flex justify-end gap-3">
                    <button type="button" onClick={() => confirmRef.current?.close()} className={`min-h-11 px-4 rounded border border-[#8b839a] text-sm font-semibold cursor-pointer hover:bg-[#eceaf1] ${focus}`}>
                        Cancel
                    </button>
                    <button type="button" onClick={confirmDelete} className={`min-h-11 px-4 rounded bg-[#b3261e] text-white text-sm font-semibold cursor-pointer hover:bg-[#8f1d17] ${focus}`}>
                        Delete
                    </button>
                </div>
            </dialog>

        </div>
    )
}

export default DocumentsPage