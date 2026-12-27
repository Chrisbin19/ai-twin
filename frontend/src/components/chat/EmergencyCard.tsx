import { PhoneIcon } from "./icons"

/** The heading and numbers are fixed here, so they never depend on what the LLM writes. */
function EmergencyCard({ text }: { text: string }) {
    const callButton = "flex-1 min-h-12 px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"

    return (
        <div role="alert" className="bg-red-50 border-2 border-red-300 rounded-2xl p-4 sm:p-5">
            <p className="text-base font-semibold text-red-800">This may be an emergency</p>
            <p className="mt-1.5 text-[15px] text-red-950 leading-relaxed whitespace-pre-wrap wrap-anywhere">
                {text || "Please call for help now."}
            </p>
            <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
                <a href="tel:112" className={`${callButton} bg-red-700 text-white hover:bg-red-800`}>
                    <PhoneIcon className="w-4 h-4" />
                    Call 112
                </a>
                <a href="tel:108" className={`${callButton} bg-white text-red-800 border border-red-300 hover:bg-red-100`}>
                    <PhoneIcon className="w-4 h-4" />
                    Call 108 (ambulance)
                </a>
            </div>
        </div>
    )
}

export default EmergencyCard
