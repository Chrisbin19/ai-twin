import { Link } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";

function Dashboard() {
    const { user, loading, logout } = useAuth()
    return (
        <div className="min-h-screen flex flex-col">

            {/* Navbar */}
            <nav className="sticky top-0 z-50 w-full bg-white border-b border-gray-200 px-8 py-3">
                <div className="max-w-7xl mx-auto flex items-center justify-between">

                    {/* Logo */}
                    <Link to="/" className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-violet-600 rounded-lg flex items-center justify-center">
                            <span className="text-white font-bold text-xl">✧</span>
                        </div>
                        <span className="text-xl font-bold text-gray-900">
                            AI Twin
                        </span>
                    </Link>

                    {/* Navigation Links */}
                    <div className="hidden md:flex items-center gap-8">
                        <Link to="/experts" className="text-sm font-medium text-gray-700 hover:text-violet-600">
                            Explore Experts
                        </Link>

                        <a href="#how-it-works" className="text-sm font-medium text-gray-700 hover:text-violet-600">
                            How It Works
                        </a>

                        <a href="#about" className="text-sm font-medium text-gray-700 hover:text-violet-600">
                            About
                        </a>
                    </div>

                    {/* Authentication Buttons */}
                    {!loading && (user ? (
                        <div className="flex items-center gap-8">
                            <div className="flex items-center gap-2">
                                <div className="w-9 h-9 shrink-0 rounded-full bg-violet-100 text-violet-700 flex items-center justify-center text-sm font-semibold uppercase">
                                    {user.username[0]}
                                </div>
                                <p className="hidden sm:block max-w-32 truncate text-sm font-medium text-gray-800">
                                    {user.username}
                                </p>
                            </div>

                            <button onClick={logout} className="px-4 py-2 bg-white text-red-600 text-sm font-medium border border-red-200 rounded-lg hover:bg-red-50 hover:border-red-300 transition duration-200">
                                Logout
                            </button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-3">
                            <Link to="/login" className="px-5 py-2.5 text-sm font-medium text-gray-800 border border-gray-200 rounded-lg hover:bg-gray-50 transition duration-200">
                                Log in
                            </Link>

                            <Link to="/register" className="px-5 py-2.5 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium rounded-lg transition duration-200">
                                Sign up
                            </Link>
                        </div>
                    ))}

                </div>
            </nav>

            {/* Hero Section */}
            <div className="w-full px-6 md:px-10 py-8 bg-violet-50">

                <div className="max-w-7xl mx-auto bg-[#251447] rounded-2xl p-8 md:p-10 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">

                    {/* Left Section */}
                    <div className="flex flex-col gap-5">

                        <span className="w-fit px-4 py-1 bg-violet-900 text-violet-200 text-xs font-medium rounded-full">
                            YOUR EXPERT, ALWAYS WITH YOU
                        </span>

                        <h1 className="text-4xl md:text-5xl font-bold text-white leading-tight">
                            Get expert answers, whenever you need them.
                        </h1>

                        <p className="text-violet-200 text-base leading-relaxed">
                            Explore expert knowledge through AI twins trained on their
                            public knowledge and expertise.
                        </p>

                        {/* Search and Explore Button */}
                        <div className="flex flex-col sm:flex-row gap-3">

                            <input
                                type="text"
                                placeholder="What would you like to know?"
                                className="w-full px-4 py-3 rounded-lg bg-white text-gray-800 text-sm outline-none"
                            />

                            <Link
                                to="/experts"
                                className="whitespace-nowrap px-5 py-3 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium rounded-lg text-center transition duration-200"
                            >
                                Explore AI Twins →
                            </Link>

                        </div>
                    </div>

                    {/* Right Section - Sample Chat */}
                    <div className="bg-white rounded-xl overflow-hidden shadow-lg">

                        {/* Chat Header */}
                        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">

                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 bg-violet-600 rounded-lg flex items-center justify-center text-white">
                                    ✧
                                </div>

                                <span className="font-semibold text-gray-900 text-sm">
                                    Doctor's AI Twin
                                </span>
                            </div>

                            <span className="px-3 py-1 bg-violet-100 text-violet-700 text-xs font-medium rounded-full">
                                SAMPLE CHAT
                            </span>

                        </div>

                        {/* Chat Body */}
                        <div className="p-5 flex flex-col gap-4 bg-gray-50">

                            {/* User Message */}
                            <div className="self-end bg-violet-100 text-gray-900 text-sm px-4 py-3 rounded-xl">
                                What should I bring to my first appointment?
                            </div>

                            {/* AI Response */}
                            <div className="flex flex-col gap-2">

                                <div className="flex items-center gap-2">
                                    <span className="text-gray-900 text-sm font-semibold">
                                        Doctor's AI Twin
                                    </span>

                                    <span className="px-2 py-1 bg-violet-100 text-violet-700 text-xs rounded-full">
                                        AI-generated
                                    </span>
                                </div>

                                <div className="bg-white border border-gray-200 rounded-xl p-4 text-sm text-gray-700 leading-relaxed">
                                    Bring a list of your medications and supplements.
                                    If the clinic asked for forms or records, bring
                                    those too. It can help to write down the questions
                                    you want to ask.
                                </div>

                            </div>

                        </div>

                        {/* Disclaimer */}
                        <div className="px-5 py-3 border-t border-gray-200">
                            <p className="text-xs text-gray-500">
                                This is an example, not a live chat.
                            </p>
                        </div>

                    </div>

                </div>
            </div>

            {/* How AI Twin Works */}
            <section id="how-it-works" className="w-full px-6 md:px-10 py-10 bg-white">

                <div className="max-w-7xl mx-auto">

                    {/* Section Heading */}
                    <div className="mb-6">
                        <div className="w-8 h-1 bg-violet-600 mb-3 rounded-full"></div>

                        <h2 className="text-3xl font-bold text-[#251447]">
                            How AI Twin Works
                        </h2>
                    </div>

                    {/* Steps */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

                        {/* Step 1 */}
                        <div className="bg-violet-50 rounded-xl p-6 flex flex-col gap-3">


                            <h3 className="text-lg font-bold text-[#251447]">
                                Find an expert
                            </h3>

                            <p className="text-sm text-gray-600 leading-relaxed">
                                Explore available doctors and their AI Twins to find
                                the expertise relevant to your needs.
                            </p>
                        </div>

                        {/* Step 2 */}
                        <div className="bg-violet-50 rounded-xl p-6 flex flex-col gap-3">


                            <h3 className="text-lg font-bold text-[#251447]">
                                Ask questions
                            </h3>

                            <p className="text-sm text-gray-600 leading-relaxed">
                                Ask general questions and receive answers based on
                                the expert's public knowledge.
                            </p>
                        </div>

                        {/* Step 3 */}
                        <div className="bg-violet-50 rounded-xl p-6 flex flex-col gap-3">


                            <h3 className="text-lg font-bold text-[#251447]">
                                Connect with experts
                            </h3>

                            <p className="text-sm text-gray-600 leading-relaxed">
                                Reach out to the relevant expert or your care team
                                when you need professional guidance.
                            </p>
                        </div>

                    </div>

                </div>
            </section>

        </div>
    );
}

export default Dashboard;