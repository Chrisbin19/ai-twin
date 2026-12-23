
import { useRef, useState } from "react"
import { toast } from "sonner"
import Sidebar from "../../components/navbar/sidebar"

function UploadPage() {
    const fileInputRef = useRef<HTMLInputElement>(null)

    const [files, setFiles] = useState<File[]>([])
    const [isDragging, setIsDragging] = useState(false)
    const [visibility, setVisibility] = useState("PRIVATE")
    const [isUploading, setIsUploading] = useState(false)

    const handleFiles = (selectedFiles: FileList | null) => {
        if (!selectedFiles) return

        const allowedTypes = [".pdf", ".docx", ".txt"]

        const validFiles = Array.from(selectedFiles).filter(file => {
            const extension = file.name.substring(
                file.name.lastIndexOf(".")
            ).toLowerCase()

            return allowedTypes.includes(extension) &&
                file.size <= 10 * 1024 * 1024
        })

        if (validFiles.length !== selectedFiles.length) {
            toast.error("Some files were rejected. Check file type and 10 MB limit.")
        }

        setFiles(prev => [...prev, ...validFiles])
    }

    const removeFile = (index: number) => {
        setFiles(prev => prev.filter((_, i) => i !== index))
    }

    const handleUpload = async () => {
        if (files.length === 0 || isUploading) return

        setIsUploading(true)

        let successCount = 0
        let failedCount = 0

        for (const file of files) {
            const formData = new FormData()

            formData.append("file", file)
            formData.append("visibility", visibility)

            try {
                const response = await fetch("/documents/upload", {
                    method: "POST",
                    credentials: "include",
                    body: formData
                })

                if (!response.ok) {
                    const errorData = await response.json().catch(() => null)
                    throw new Error(errorData?.detail || "Upload failed")
                }

                successCount++

                setFiles(prev => prev.filter(f => f !== file))

            } catch (error) {
                failedCount++
                console.error(`Failed to upload ${file.name}:`, error)
                toast.error(`${file.name}: ${error instanceof Error ? error.message : "Upload failed"}`)
            }
        }

        if (successCount > 0) {
            toast.success(`${successCount} file(s) uploaded successfully`)
        }

        if (failedCount > 0) {
            toast.error(`${failedCount} file(s) could not be uploaded`)
        }

        setIsUploading(false)
    }

    return (
        <div className="flex min-h-screen bg-[#f3f1f8]">

            <Sidebar />

            {/* Main content */}
            <div className="flex-1 min-w-0">

                {/* Top navigation */}
                <div className="h-14 bg-white border-b border-gray-200 px-6 md:px-10 flex items-center justify-between">

                    <div>
                        <p className="text-sm font-semibold text-gray-800">
                            Upload files
                        </p>

                        <p className="text-[11px] text-gray-400">
                            Expert workspace / Maya Chen
                        </p>
                    </div>

                    <span className="text-xs bg-green-50 text-green-700 px-3 py-1 rounded-full">
                        Twin published
                    </span>

                </div>

                {/* Page content */}
                <div className="p-6 md:p-10">

                    {/* Heading */}
                    <div className="mb-8">
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
                            Upload files
                        </h1>

                        <p className="text-sm text-gray-500 mt-2">
                            Add reference material your AI twin can use to answer questions.
                        </p>
                    </div>

                    {/* Content grid */}
                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

                        {/* Upload section */}
                        <div className="xl:col-span-2 bg-white border border-gray-200 rounded-xl p-6 shadow-sm">

                            <h2 className="text-sm font-semibold text-gray-800">
                                Add knowledge files
                            </h2>

                            <p className="text-xs text-gray-500 mt-1 mb-5">
                                Select files you have permission to share.
                            </p>

                            {/* Visibility */}
                            <div className="mb-5">
                                <label className="block text-xs font-semibold text-gray-700 mb-2">
                                    Document visibility
                                </label>

                                <select
                                    value={visibility}
                                    onChange={(e) => setVisibility(e.target.value)}
                                    disabled={isUploading}
                                    className="w-full sm:w-64 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-700 outline-none focus:border-violet-500"
                                >
                                    <option value="PRIVATE">Private - Only expert</option>
                                    <option value="PUBLIC">Public - Available to visitors</option>
                                </select>
                            </div>

                            {/* Drag and drop area */}
                            <div
                                onDragOver={(e) => {
                                    e.preventDefault()
                                    setIsDragging(true)
                                }}
                                onDragLeave={() => setIsDragging(false)}
                                onDrop={(e) => {
                                    e.preventDefault()
                                    setIsDragging(false)

                                    if (!isUploading) {
                                        handleFiles(e.dataTransfer.files)
                                    }
                                }}
                                className={`border-2 border-dashed rounded-xl min-h-44 flex flex-col items-center justify-center p-5 transition
                                    ${isDragging
                                        ? "border-violet-500 bg-violet-50"
                                        : "border-gray-300 bg-[#faf9fd] hover:border-violet-300"
                                    }`}
                            >

                                <div className="w-11 h-11 rounded-xl bg-violet-100 flex items-center justify-center mb-3">
                                    <span className="text-violet-600 text-2xl">
                                        ⇧
                                    </span>
                                </div>

                                <p className="text-sm font-semibold text-gray-800">
                                    Drag and drop files here
                                </p>

                                <p className="text-xs text-gray-500 mt-2">
                                    PDF, DOCX, TXT or MD - Up to 10 MB each
                                </p>

                                <button
                                    type="button"
                                    disabled={isUploading}
                                    onClick={() => fileInputRef.current?.click()}
                                    className="mt-5 px-5 py-2 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-800 hover:bg-gray-50 hover:border-violet-300 transition disabled:opacity-50"
                                >
                                    Browse files
                                </button>

                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    multiple
                                    accept=".pdf,.docx,.txt"
                                    className="hidden"
                                    onChange={(e) => {
                                        handleFiles(e.target.files)
                                        e.target.value = ""
                                    }}
                                />

                            </div>

                            {/* Selected files */}
                            {files.length > 0 && (
                                <div className="mt-5 flex flex-col gap-3">

                                    {files.map((file, index) => (
                                        <div
                                            key={`${file.name}-${index}`}
                                            className="flex items-center gap-3 border border-gray-200 rounded-lg p-3"
                                        >

                                            <div className="w-9 h-9 rounded-lg bg-violet-50 flex items-center justify-center">
                                                <span className="text-violet-600">
                                                    ▤
                                                </span>
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs font-semibold text-gray-800 truncate">
                                                    {file.name}
                                                </p>

                                                <p className="text-[11px] text-gray-500 mt-1">
                                                    {(file.size / 1024).toFixed(1)} KB
                                                </p>
                                            </div>

                                            <span className="text-[10px] text-green-700 bg-green-50 px-2 py-1 rounded-full">
                                                Ready
                                            </span>

                                            <button
                                                type="button"
                                                disabled={isUploading}
                                                onClick={() => removeFile(index)}
                                                className="text-gray-400 hover:text-red-500 px-2 disabled:opacity-50"
                                                title="Remove file"
                                            >
                                                ✕
                                            </button>

                                        </div>
                                    ))}

                                </div>
                            )}

                            {/* Upload button */}
                            <button
                                type="button"
                                onClick={handleUpload}
                                disabled={files.length === 0 || isUploading}
                                className="mt-5 bg-violet-600 hover:bg-violet-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-xs font-medium px-4 py-2.5 rounded-lg transition"
                            >
                                {isUploading
                                    ? "Uploading..."
                                    : `⇧ Upload ${files.length > 0
                                        ? `${files.length} ${files.length === 1 ? "file" : "files"}`
                                        : "files"}`
                                }
                            </button>

                        </div>

                        {/* Instructions section */}
                        <div className="bg-white border border-gray-200 rounded-xl p-6 h-fit shadow-sm">

                            <h2 className="text-sm font-semibold text-gray-800 mb-6">
                                Before you upload
                            </h2>

                            <div className="flex flex-col gap-6">

                                <div className="flex gap-3">
                                    <div className="w-9 h-9 shrink-0 bg-violet-50 rounded-lg flex items-center justify-center text-violet-600">
                                        ▤
                                    </div>

                                    <div>
                                        <p className="text-xs font-semibold text-gray-800">
                                            Choose reliable sources
                                        </p>

                                        <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
                                            Upload current material that reflects your expertise.
                                        </p>
                                    </div>
                                </div>

                                <div className="flex gap-3">
                                    <div className="w-9 h-9 shrink-0 bg-violet-50 rounded-lg flex items-center justify-center text-violet-600">
                                        ♙
                                    </div>

                                    <div>
                                        <p className="text-xs font-semibold text-gray-800">
                                            Protect sensitive data
                                        </p>

                                        <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
                                            Remove personal or confidential information before uploading.
                                        </p>
                                    </div>
                                </div>

                                <div className="flex gap-3">
                                    <div className="w-9 h-9 shrink-0 bg-violet-50 rounded-lg flex items-center justify-center text-violet-600">
                                        ▱
                                    </div>

                                    <div>
                                        <p className="text-xs font-semibold text-gray-800">
                                            Review file status
                                        </p>

                                        <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
                                            Files become available to your twin after processing.
                                        </p>
                                    </div>
                                </div>

                            </div>

                        </div>

                    </div>

                </div>

            </div>

        </div>
    )
}

export default UploadPage
