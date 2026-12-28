import { useRef, useState } from "react"
import { toast } from "sonner"
import "@fontsource-variable/schibsted-grotesk"
import Sidebar from "../sidebar/page"

type SelectedFile = {
    id: string
    file: File
    error?: string
}

// Keep these the same as the backend
const allowedTypes = [".pdf", ".docx", ".txt"]
const maxSize = 10 * 1024 * 1024

const visibilityOptions = [
    { value: "PRIVATE", label: "Private", text: "Not used to answer visitors." },
    { value: "PUBLIC", label: "Public", text: "Your twin can use it to answer visitors." },
]

const focus =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#251447]"

function formatSize(bytes: number) {
    return bytes < 1024 * 1024
        ? `${Math.max(1, Math.round(bytes / 1024))} KB`
        : `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function UploadPage() {
    const fileInputRef = useRef<HTMLInputElement>(null)

    const [files, setFiles] = useState<SelectedFile[]>([])
    const [isDragging, setIsDragging] = useState(false)
    const [visibility, setVisibility] = useState("PRIVATE")
    const [uploadingId, setUploadingId] = useState<string | null>(null)

    const isUploading = uploadingId !== null

    const handleFiles = (selectedFiles: FileList | null) => {
        if (!selectedFiles) return

        const accepted: SelectedFile[] = []

        for (const file of Array.from(selectedFiles)) {
            const extension = file.name.substring(file.name.lastIndexOf(".")).toLowerCase()

            if (!allowedTypes.includes(extension)) {
                toast.error(`${file.name} is not a PDF, DOCX or TXT file`)
            } else if (file.size > maxSize) {
                toast.error(`${file.name} is larger than 10 MB`)
            } else {
                accepted.push({ id: `${file.name}-${file.size}-${file.lastModified}`, file })
            }
        }

        // the same file is only added once
        setFiles(prev => [
            ...prev,
            ...accepted.filter(item => !prev.some(p => p.id === item.id)),
        ])
    }

    const removeFile = (id: string) => {
        setFiles(prev => prev.filter(item => item.id !== id))
    }

    const handleUpload = async () => {
        if (files.length === 0 || isUploading) return

        let successCount = 0

        // the backend takes one file per request
        for (const { id, file } of files) {
            setUploadingId(id)

            const formData = new FormData()
            formData.append("file", file)
            formData.append("visibility", visibility)

            try {
                const response = await fetch("/documents/upload", {
                    method: "POST",
                    credentials: "include",
                    body: formData,
                })

                if (!response.ok) {
                    const data = await response.json().catch(() => null)
                    throw new Error(typeof data?.detail === "string" ? data.detail : "Upload failed")
                }

                successCount++
                removeFile(id)
            } catch (error) {
                const message = error instanceof Error ? error.message : "Upload failed"
                setFiles(prev => prev.map(item => (item.id === id ? { ...item, error: message } : item)))
            }
        }

        setUploadingId(null)

        const failedCount = files.length - successCount
        if (successCount > 0) {
            toast.success(`${successCount} ${successCount === 1 ? "document" : "documents"} uploaded`)
        }
        if (failedCount > 0) {
            toast.error(`${failedCount} ${failedCount === 1 ? "document" : "documents"} could not be uploaded`)
        }
    }

    return (
        <div className="flex min-h-screen bg-white text-[#251447] font-['Schibsted_Grotesk_Variable',sans-serif]">

            <Sidebar />

            <main className="flex-1 min-w-0 px-5 md:px-10 xl:px-14 pt-10 md:pt-12 pb-24">
                <div className="max-w-7xl">

                    {/* Heading */}
                    <h1 className="text-4xl md:text-[2.75rem] font-bold leading-tight tracking-[-0.03em]">
                        Upload documents
                    </h1>
                    <p className="mt-2 text-lg text-[#5a5069]">
                        Your twin answers visitors using your public documents.
                    </p>

                    <div className="mt-10 grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-x-14 gap-y-10 items-start">

                        {/* Files */}
                        <div className="min-w-0">
                            <div
                                onDragOver={(e) => {
                                    e.preventDefault()
                                    if (!isUploading) setIsDragging(true)
                                }}
                                onDragLeave={(e) => {
                                    // ignore moving over the text and button inside the box
                                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                                        setIsDragging(false)
                                    }
                                }}
                                onDrop={(e) => {
                                    e.preventDefault()
                                    setIsDragging(false)
                                    if (!isUploading) handleFiles(e.dataTransfer.files)
                                }}
                                className={`min-h-64 px-6 py-10 flex flex-col items-center justify-center text-center border-2 border-dashed transition-colors ${
                                    isDragging
                                        ? "border-[#251447] bg-[#dcd3ee]"
                                        : "border-[#a79fb8] bg-[#eceaf1]"
                                }`}
                            >
                                <p className="text-2xl font-bold tracking-[-0.02em]">
                                    {isDragging ? "Drop to add" : "Drag your files here"}
                                </p>
                                <p className="mt-2 text-[#5a5069]">
                                    PDF, DOCX or TXT, up to 10 MB each
                                </p>

                                <button
                                    type="button"
                                    disabled={isUploading}
                                    onClick={() => fileInputRef.current?.click()}
                                    className={`mt-6 min-h-11 px-6 rounded border-2 border-[#251447] bg-white font-semibold cursor-pointer hover:bg-[#251447] hover:text-white disabled:opacity-50 disabled:pointer-events-none ${focus}`}
                                >
                                    Choose files
                                </button>

                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    multiple
                                    accept={allowedTypes.join(",")}
                                    className="hidden"
                                    onChange={(e) => {
                                        handleFiles(e.target.files)
                                        e.target.value = ""
                                    }}
                                />
                            </div>

                            <p className="mt-3 text-sm text-[#5a5069]">
                                Remove personal or confidential information before you upload.
                            </p>

                            {/* Selected files */}
                            {files.length > 0 && (
                                <ul className="mt-6 border-t border-[#dcd9e3] divide-y divide-[#dcd9e3]">
                                    {files.map(({ id, file, error }) => (
                                        <li key={id} className="py-3 flex items-center justify-between gap-5">
                                            <div className="min-w-0">
                                                <p className="font-semibold truncate">{file.name}</p>
                                                {error && uploadingId !== id ? (
                                                    <p className="text-sm text-[#b3261e]">{error}</p>
                                                ) : (
                                                    <p className="text-sm text-[#5a5069]">
                                                        {uploadingId === id ? "Uploading..." : formatSize(file.size)}
                                                    </p>
                                                )}
                                            </div>

                                            <button
                                                type="button"
                                                disabled={isUploading}
                                                onClick={() => removeFile(id)}
                                                aria-label={`Remove ${file.name}`}
                                                className={`shrink-0 min-h-11 underline underline-offset-4 cursor-pointer disabled:opacity-40 disabled:cursor-default ${focus}`}
                                            >
                                                Remove
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        {/* Visibility and upload */}
                        <div>
                            <fieldset disabled={isUploading}>
                                <legend className="text-xl font-bold tracking-[-0.02em]">
                                    Who can use these?
                                </legend>

                                <div className="mt-4 border-t border-[#dcd9e3] divide-y divide-[#dcd9e3] border-b">
                                    {visibilityOptions.map((option) => (
                                        <label key={option.value} className="flex items-start gap-3 py-4 cursor-pointer">
                                            <input
                                                type="radio"
                                                name="visibility"
                                                value={option.value}
                                                checked={visibility === option.value}
                                                onChange={(e) => setVisibility(e.target.value)}
                                                className={`mt-0.5 size-5 shrink-0 accent-[#251447] ${focus}`}
                                            />
                                            <span>
                                                <span className="block font-semibold">{option.label}</span>
                                                <span className="block mt-0.5 text-[#5a5069]">{option.text}</span>
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>

                            <button
                                type="button"
                                onClick={handleUpload}
                                disabled={files.length === 0 || isUploading}
                                className={`mt-6 w-full min-h-12 px-6 rounded bg-[#251447] text-white font-semibold cursor-pointer hover:bg-[#3b2468] disabled:bg-[#dcd9e3] disabled:text-[#5a5069] disabled:cursor-not-allowed ${focus}`}
                            >
                                {isUploading
                                    ? "Uploading..."
                                    : files.length > 1
                                        ? `Upload ${files.length} documents`
                                        : "Upload document"}
                            </button>
                        </div>

                    </div>

                </div>
            </main>

        </div>
    )
}

export default UploadPage