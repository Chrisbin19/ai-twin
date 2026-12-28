import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import "@fontsource-variable/schibsted-grotesk";
import { useAuth } from "../../../auth/AuthContext";

const focus =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#251447]";

// Add a page to the sidebar by adding a line here
const links = [
    { to: "/expert/dashboard", label: "Dashboard" },
    { to: "/expert/upload", label: "Upload document" },
    { to: "/expert/documents", label: "Documents" },
    { to: "/expert/questions", label: "Visitor questions" },
    { to: "/expert/profile", label: "Profile" },
];

function Logo() {
    const bubble = "M3 0h14a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H8l-5 5v-5a3 3 0 0 1-3-3V3a3 3 0 0 1 3-3z";

    return (
        <svg viewBox="0 0 30 29" className="h-7 w-auto" aria-hidden="true">
            <path d={bubble} fill="#251447" />
            <path d={bubble} transform="translate(9 8)" fill="#a98fdc" stroke="#fff" strokeWidth="2" />
        </svg>
    );
}

function Sidebar() {
    const { user, logout } = useAuth();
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
                    className="fixed inset-0 z-40 bg-[#251447]/50 md:hidden"
                />
            )}

            <aside
                id="expert-sidebar"
                className={`${open ? "flex" : "hidden"} md:flex fixed inset-y-0 left-0 z-50 md:sticky md:top-0 md:z-auto h-dvh w-60 shrink-0 flex-col overflow-y-auto bg-[#eceaf1] px-4 py-6 text-[#251447] font-['Schibsted_Grotesk_Variable',sans-serif]`}
            >
                <Link to="/" className={`flex items-center gap-2.5 px-3 text-lg font-bold ${focus}`}>
                    <Logo />
                    AI Twin
                </Link>

                <nav aria-label="Expert workspace" className="mt-8 flex flex-col gap-1">
                    {links.map((link) => (
                        <NavLink
                            key={link.to}
                            to={link.to}
                            onClick={() => setOpen(false)}
                            className={({ isActive }) =>
                                `flex items-center min-h-11 px-3 rounded ${focus} ${
                                    isActive
                                        ? "bg-[#251447] text-white font-semibold"
                                        : "hover:bg-[#dcd8e6]"
                                }`
                            }
                        >
                            {link.label}
                        </NavLink>
                    ))}
                </nav>

                {/* mt-auto pushes this to the bottom */}
                <div className="mt-auto pt-6">
                    <div className="border-t border-[#cfcad9] pt-4 px-3">
                        <p className="truncate font-semibold">{user?.username}</p>
                        <button
                            onClick={logout}
                            className={`min-h-11 cursor-pointer underline underline-offset-4 decoration-[#8b839a] hover:decoration-[#251447] ${focus}`}
                        >
                            Log out
                        </button>
                    </div>
                </div>
            </aside>

            {/* Small screens: button that opens the menu */}
            {!open && (
                <button
                    onClick={() => setOpen(true)}
                    aria-expanded={open}
                    aria-controls="expert-sidebar"
                    className={`md:hidden fixed bottom-5 left-5 z-40 min-h-12 px-6 rounded border-2 border-white bg-[#251447] text-white font-semibold shadow-lg cursor-pointer ${focus}`}
                >
                    Menu
                </button>
            )}
        </>
    );
}

export default Sidebar;