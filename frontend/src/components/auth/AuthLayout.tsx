// Save as: src/components/auth/AuthLayout.tsx
import type { ReactNode } from "react"
import { Link, Outlet } from "react-router-dom"
import "@fontsource-variable/schibsted-grotesk"
import Logo from "../brand/Logo"
import AuthArt from "./AuthArt"

/** The page around the login and register forms. Works as a route layout or around children. */
function AuthLayout({ children }: { children?: ReactNode }) {
    return (
        <div className="min-h-dvh lg:grid lg:grid-cols-[1fr_1.05fr] bg-wall text-ink font-['Schibsted_Grotesk_Variable',sans-serif]">

            <div className="min-h-dvh flex flex-col px-4 sm:px-10">
                <header className="pt-4 sm:pt-6 lg:pt-9 short:pt-4">
                    <Link
                        to="/"
                        className="inline-flex rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine"
                    >
                        <Logo />
                    </Link>
                </header>

                <main className="flex-1 flex flex-col justify-center pt-4 pb-12 sm:pt-7 sm:pb-10 short:pt-2 short:pb-9">
                    <div className="auth-bubble w-full max-w-sm sm:max-w-[28.5rem] mx-auto px-5 py-5 sm:px-9 sm:py-8 short:py-6 shorter:py-5">
                        {children ?? <Outlet />}
                    </div>
                </main>
            </div>

            {/* Hidden on phones and tablets, so the form comes first */}
            <div className="hidden lg:block sticky top-0 h-dvh">
                <AuthArt />
            </div>

        </div>
    )
}

export default AuthLayout