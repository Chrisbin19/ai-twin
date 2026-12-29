import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import "@fontsource-variable/schibsted-grotesk";
import AccountMenu from "../../../components/account/AccountMenu";
import Logo from "../../../components/brand/Logo";

const focus =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine";

// Add a page to the sidebar by adding a line here
const links = [
    { to: "/expert/dashboard", label: "Dashboard" },
    { to: "/expert/upload", label: "Upload document" },
    { to: "/expert/documents", label: "Documents" },
    { to: "/expert/questions", label: "Visitor questions" },
    { to: "/expert/faqs", label: "FAQs" },
    { to: "/chat", label: "Chat" },
];

function Sidebar() {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (!open) return;
        const closeOnEscape = (e: KeyboardEvent) => {
            if (e.key === "Escape") setOpen(false);
        };
        window.addEventListener("keydown", closeOnEscape);
        return () => window.removeEventListener("keydown", closeOnEscape);
    }, [open]);

    return (
        <>
            {/* Small screens: dark background behind the open menu */}
            {open && (
                <div
                    onClick={() => setOpen(false)}
                    className="fixed inset-0 z-40 bg-pine/50 md:hidden"
                />
            )}

            <aside
                id="expert-sidebar"
                className={`${open ? "flex" : "hidden"} md:flex fixed inset-y-0 left-0 z-50 md:sticky md:top-0 md:z-auto h-dvh w-60 shrink-0 flex-col overflow-y-auto bg-shade px-4 pb-3 text-ink font-['Schibsted_Grotesk_Variable',sans-serif]`}
            >
                <div className="h-16 shrink-0 flex items-center px-3">
                    <Link to="/" className={`inline-flex rounded ${focus}`}>
                        <Logo />
                    </Link>
                </div>

                <nav aria-label="Expert workspace" className="mt-3 flex flex-col gap-1">
                    {links.map((link) => (
                        <NavLink
                            key={link.to}
                            to={link.to}
                            onClick={() => setOpen(false)}
                            className={({ isActive }) =>
                                `flex items-center min-h-11 px-3 rounded ${focus} ${
                                    isActive
                                        ? "bg-pine text-white font-semibold"
                                        : "hover:bg-line"
                                }`
                            }
                        >
                            {link.label}
                        </NavLink>
                    ))}
                </nav>

                {/* mt-auto pushes this to the bottom */}
                <div className="mt-auto pt-6">
                    <div className="pt-3 border-t border-line-strong/50">
                        <AccountMenu place="sidebar" />
                    </div>
                </div>
            </aside>

            {/* Small screens: button that opens the menu */}
            {!open && (
                <button
                    onClick={() => setOpen(true)}
                    aria-expanded={open}
                    aria-controls="expert-sidebar"
                    className={`md:hidden fixed bottom-5 left-5 z-40 min-h-12 px-6 rounded border-2 border-white bg-pine text-white font-semibold shadow-lg cursor-pointer ${focus}`}
                >
                    Menu
                </button>
            )}
        </>
    );
}

export default Sidebar;