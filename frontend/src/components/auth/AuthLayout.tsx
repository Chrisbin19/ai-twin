import { Link, Outlet } from "react-router-dom";
import "@fontsource-variable/schibsted-grotesk";
import "@fontsource-variable/literata";
import Logo from "../brand/Logo";
import TwinBubble from "./TwinBubble";

// Shared by login and register. It's a parent route, so the bubble stays put when moving between them.
function AuthLayout() {
    return (
        <div className="min-h-dvh flex flex-col bg-wall text-ink font-['Schibsted_Grotesk_Variable',sans-serif]">
            <div className="flex-1 w-full max-w-[84rem] mx-auto px-6 sm:px-10 lg:px-16 flex flex-col">
                <header className="py-6 lg:py-8 max-lg:w-full max-lg:max-w-[23rem] max-lg:mx-auto">
                    <Link to="/" className="inline-flex rounded chat-focus">
                        <Logo />
                    </Link>
                </header>

                <div className="flex-1 grid lg:grid-cols-[23rem_minmax(0,1fr)] lg:items-center gap-x-16 xl:gap-x-28 pt-8 sm:pt-16 lg:pt-0 pb-12 lg:pb-16">
                    <main className="w-full max-w-[23rem] max-lg:mx-auto">
                        <Outlet />
                    </main>
                    <TwinBubble />
                </div>
            </div>
        </div>
    );
}

export default AuthLayout;
