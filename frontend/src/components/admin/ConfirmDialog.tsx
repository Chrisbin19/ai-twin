import { useLayoutEffect, useRef } from "react"
import type { ReactNode } from "react"

type Props = {
    title: string
    cancelLabel: string
    confirmLabel: string
    /** Red button, for things that can't be brought back. */
    isDestructive?: boolean
    onCancel: () => void
    onConfirm: () => void
    children: ReactNode
}

/** Opens as soon as it is shown. A native dialog keeps focus inside and closes on Escape. */
function ConfirmDialog({ title, cancelLabel, confirmLabel, isDestructive, onCancel, onConfirm, children }: Props) {
    const dialogRef = useRef<HTMLDialogElement>(null)

    // a layout effect closes it while it is still on the page, which gives focus back to the
    // button that opened it
    useLayoutEffect(() => {
        const dialog = dialogRef.current
        dialog?.showModal()
        return () => dialog?.close()
    }, [])

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="confirm-title"
            onCancel={event => {
                event.preventDefault()
                onCancel()
            }}
            className="m-auto w-[calc(100%-2rem)] max-w-md p-6 rounded-md bg-white text-ink backdrop:bg-pine-deep/60"
        >
            <h2 id="confirm-title" className="text-xl font-bold tracking-[-0.02em] wrap-anywhere">{title}</h2>
            <div className="mt-2 flex flex-col gap-3 leading-relaxed text-muted">{children}</div>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button type="button" onClick={onCancel} className="min-h-11 px-5 font-semibold border border-line-strong rounded cursor-pointer hover:bg-wall chat-focus">
                    {cancelLabel}
                </button>
                <button
                    type="button"
                    onClick={onConfirm}
                    className={`min-h-11 px-5 font-semibold text-white rounded cursor-pointer chat-focus ${
                        isDestructive ? "bg-alert hover:brightness-90" : "bg-pine hover:bg-pine-deep"
                    }`}
                >
                    {confirmLabel}
                </button>
            </div>
        </dialog>
    )
}

export default ConfirmDialog
