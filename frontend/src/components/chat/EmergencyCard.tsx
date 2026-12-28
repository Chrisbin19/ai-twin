import { PhoneIcon } from "./icons"

/** The heading and numbers are fixed here, so they never depend on what the LLM writes. */
function EmergencyCard({ text }: { text: string }) {
    const callButton = "flex-1 min-h-13 px-5 rounded flex items-center justify-center gap-2.5 text-lg font-bold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"

    return (
        <div role="alert" className="w-full bg-alert text-white rounded-md p-5 sm:p-6">
            <p className="text-2xl font-bold tracking-[-0.02em]">This may be an emergency</p>
            <p className="mt-2 text-[1.0625rem] leading-relaxed whitespace-pre-wrap wrap-anywhere">
                {text || "Please call for help now."}
            </p>
            <div className="mt-5 flex flex-col @xl:flex-row gap-3">
                <a href="tel:112" className={`${callButton} bg-white text-alert hover:bg-[#fbe9e7]`}>
                    <PhoneIcon />
                    Call 112
                </a>
                <a href="tel:108" className={`${callButton} border-2 border-white hover:bg-white/10`}>
                    <PhoneIcon />
                    Call 108 (ambulance)
                </a>
            </div>
        </div>
    )
}

export default EmergencyCard
