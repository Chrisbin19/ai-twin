/** Shown before the first message, in the middle of the page. */
function WelcomeScreen() {
    return (
        <div className="w-full max-w-5xl mx-auto px-4 sm:px-8 pt-5 sm:pt-8 pb-14 sm:pb-20 text-center">
            <h2 className="mx-auto max-w-[16ch] text-4xl sm:text-6xl font-bold leading-[1.02] tracking-[-0.035em] text-balance">
                What would you like to know?
            </h2>
            <p className="mt-3 sm:mt-4 mx-auto max-w-[46ch] text-balance sm:text-lg leading-relaxed text-muted">
                Ask about clinic hours, appointments or general health information.
            </p>
        </div>
    )
}

export default WelcomeScreen
