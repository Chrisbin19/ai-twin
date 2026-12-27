
import { NavLink, Link } from "react-router-dom"

function Sidebar() {
    const menuItems = [
        { name: "Chat", path: "/chat", icon: "✧" },
        { name: "Profile", path: "/expert/profile", icon: "♙" },
        { name: "Upload files", path: "/expert/upload", icon: "⇧" },
        { name: "Manage files", path: "/expert/manage-files", icon: "▤" },
        { name: "User queries", path: "/expert/user-queries", icon: "♧" },
        { name: "User management", path: "/expert/users", icon: "♙" }
    ]

    return (
        <div className="hidden lg:flex w-1/5 min-h-screen bg-[#20143e] text-white px-5 py-6 flex-col shrink-0">

            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 mb-10">
                <div className="w-9 h-9 bg-violet-600 rounded-lg flex items-center justify-center">
                    <span className="font-bold text-xl">✧</span>
                </div>
                <span className="text-xl font-bold">AI Twin</span>
            </Link>

            {/* Navigation */}
            <p className="text-[10px] font-semibold text-gray-400 mb-6 tracking-wider">
                EXPERT WORKSPACE
            </p>

            <div className="flex flex-col gap-1">
                {menuItems.map((item) => (
                    <NavLink
                        key={item.name}
                        to={item.path}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-3 py-2.5 rounded-lg text-[15px] transition
                            ${isActive
                                ? "bg-[#49316f] text-white"
                                : "text-gray-300 hover:bg-[#30204f] hover:text-white"
                            }`
                        }
                    >
                        <span className="text-lg w-5 text-center">{item.icon}</span>
                        <span>{item.name}</span>
                        {item.name === "User queries" && (
                            <span className="ml-auto text-xs">2</span>
                        )}
                    </NavLink>
                ))}
            </div>

            {/* Expert profile */}
            <div className="mt-auto border border-[#49316f] rounded-lg p-3">
                <p className="text-sm font-medium">Maya Chen</p>
                <p className="text-xs text-gray-400 mt-1">
                    Design systems expert
                </p>
            </div>

        </div>
    )
}

export default Sidebar
