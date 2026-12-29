// Save as: src/app/expert/faqs/page.tsx
import { useRef, useState } from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import "@fontsource-variable/schibsted-grotesk"
import ConfirmDialog from "../../../components/admin/ConfirmDialog"
import FaqForm from "../../../components/faqs/FaqForm"
import { useFaqs } from "../../../hooks/useFaqs"
import { approveFaq, deleteFaq, editFaq, rejectFaq } from "../../../services/faqs"
import type { Faq } from "../../../services/faqs"
import Sidebar from "../sidebar/page"

const dateFormat = new Intl.DateTimeFormat(undefined, {
    day: "numeric", month: "short", year: "numeric",
})

const linkButton =
    "min-h-11 px-1 rounded-sm underline underline-offset-4 decoration-line-strong cursor-pointer disabled:opacity-50 disabled:cursor-wait chat-focus"

function FaqSource({ faq }: { faq: Faq }) {
    return (
        <p className="text-[0.9375rem] text-muted">
            Drafted {dateFormat.format(new Date(faq.created_at))}
            {faq.conversation_id && (
                <>
                    {" from "}
                    <Link
                        to={`/expert/questions?chat=${faq.conversation_id}`}
                        className="underline underline-offset-4 rounded-sm chat-focus"
                    >
                        this chat
                    </Link>
                </>
            )}
        </p>
    )
}

function FaqsPage() {
    const { faqs, status, replace, remove } = useFaqs()
    const [busyIds, setBusyIds] = useState<string[]>([]) // being saved or removed right now
    const [editingId, setEditingId] = useState<string | null>(null)
    const [toDelete, setToDelete] = useState<Faq | null>(null)
    const headingRef = useRef<HTMLHeadingElement>(null)

    const pending = faqs.filter(faq => faq.status === "PENDING")
    const approved = faqs.filter(faq => faq.status === "APPROVED")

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

    const confirmDelete = () => {
        if (!toDelete) return
        const { faq_id } = toDelete
        setToDelete(null)
        void whileBusy(faq_id, async () => {
            await deleteFaq(faq_id)
            headingRef.current?.focus() // the row, which had the focus, is about to go
            remove(faq_id)
            toast.success("FAQ deleted")
        })
    }

    return (
        <div className="flex min-h-screen bg-wall text-ink font-['Schibsted_Grotesk_Variable',sans-serif]">

            <Sidebar />

            <main className="flex-1 min-w-0 px-5 md:px-10 xl:px-14 pt-10 md:pt-12 pb-24">
                <div className="max-w-4xl">

                    <h1
                        ref={headingRef}
                        tabIndex={-1}
                        className="text-4xl md:text-[2.75rem] font-bold leading-tight tracking-[-0.03em] outline-none"
                    >
                        FAQs
                    </h1>
                    <p className="mt-2 text-lg text-muted">
                        When a chat you answered is closed, a draft appears here if the answer could help
                        others. Your twin only uses the ones you approve.
                    </p>

                    {status === "loading" && <p className="mt-10 text-muted">Loading FAQs...</p>}
                    {status === "failed" && (
                        <p role="alert" className="mt-10 font-semibold text-alert">
                            Couldn't load your FAQs. Refresh the page to try again.
                        </p>
                    )}

                    {status === "ready" && (
                        <>
                            <section aria-labelledby="pending-title" className="mt-10">
                                <h2 id="pending-title" className="text-2xl font-bold tracking-[-0.02em]">
                                    Pending
                                </h2>
                                <div className="mt-3 border-t border-line-strong">
                                    {pending.length === 0 && (
                                        <p className="py-6 text-muted">Nothing to review.</p>
                                    )}
                                    <ul className="divide-y divide-line">
                                        {pending.map(faq => (
                                            <li key={faq.faq_id} className="py-6">
                                                <div className="mb-4">
                                                    <FaqSource faq={faq} />
                                                </div>
                                                <FaqForm
                                                    faq={faq}
                                                    submitLabel="Approve"
                                                    otherLabel="Reject"
                                                    isBusy={busyIds.includes(faq.faq_id)}
                                                    onSubmit={text => void whileBusy(faq.faq_id, async () => {
                                                        const saved = await approveFaq(faq.faq_id, text)
                                                        headingRef.current?.focus()
                                                        replace(saved)
                                                        toast.success("Approved. Your twin can use this answer now.")
                                                    })}
                                                    onOther={() => void whileBusy(faq.faq_id, async () => {
                                                        await rejectFaq(faq.faq_id)
                                                        headingRef.current?.focus()
                                                        remove(faq.faq_id)
                                                        toast.success("Draft rejected")
                                                    })}
                                                />
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </section>

                            <section aria-labelledby="approved-title" className="mt-12">
                                <h2 id="approved-title" className="text-2xl font-bold tracking-[-0.02em]">
                                    Approved
                                </h2>
                                <div className="mt-3 border-t border-line-strong">
                                    {approved.length === 0 && (
                                        <p className="py-6 text-muted">No approved FAQs yet.</p>
                                    )}
                                    <ul className="divide-y divide-line">
                                        {approved.map(faq => {
                                            const isBusy = busyIds.includes(faq.faq_id)
                                            return (
                                                <li key={faq.faq_id} aria-busy={isBusy} className="py-6">
                                                    {editingId === faq.faq_id ? (
                                                        <FaqForm
                                                            faq={faq}
                                                            submitLabel="Save"
                                                            otherLabel="Cancel"
                                                            isBusy={isBusy}
                                                            onSubmit={text => void whileBusy(faq.faq_id, async () => {
                                                                replace(await editFaq(faq.faq_id, text))
                                                                setEditingId(null)
                                                                toast.success("FAQ saved")
                                                            })}
                                                            onOther={() => setEditingId(null)}
                                                        />
                                                    ) : (
                                                        <>
                                                            <h3 className="font-semibold wrap-anywhere">{faq.question}</h3>
                                                            <p className="mt-1.5 leading-relaxed whitespace-pre-wrap wrap-anywhere">
                                                                {faq.answer}
                                                            </p>
                                                            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-8">
                                                                <FaqSource faq={faq} />
                                                                <div className="flex gap-5">
                                                                    <button
                                                                        type="button"
                                                                        disabled={isBusy}
                                                                        onClick={() => setEditingId(faq.faq_id)}
                                                                        aria-label={`Edit: ${faq.question}`}
                                                                        className={linkButton}
                                                                    >
                                                                        Edit
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        disabled={isBusy}
                                                                        onClick={() => setToDelete(faq)}
                                                                        aria-label={`Delete: ${faq.question}`}
                                                                        className={`${linkButton} hover:text-alert hover:decoration-alert`}
                                                                    >
                                                                        Delete
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </>
                                                    )}
                                                </li>
                                            )
                                        })}
                                    </ul>
                                </div>
                            </section>
                        </>
                    )}

                </div>
            </main>

            {toDelete && (
                <ConfirmDialog
                    title="Delete this FAQ?"
                    cancelLabel="Keep FAQ"
                    confirmLabel="Delete FAQ"
                    isDestructive
                    onCancel={() => setToDelete(null)}
                    onConfirm={confirmDelete}
                >
                    <p className="wrap-anywhere">
                        "{toDelete.question}" will be removed, and your twin will stop using it. This can't be undone.
                    </p>
                </ConfirmDialog>
            )}

        </div>
    )
}

export default FaqsPage
