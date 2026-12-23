import { Link } from "react-router-dom"

function NotFound() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-[#f3f1f8] px-6">

            <div className="text-center">

                <h1 className="text-8xl font-bold text-violet-600">
                    404
                </h1>

                <h2 className="text-2xl font-semibold text-gray-900 mt-4">
                    Page Not Found
                </h2>

                <p className="text-sm text-gray-500 mt-3">
                    Sorry, the page you are looking for doesn't exist
                    or may have been moved.
                </p>

                <Link
                    to="/"
                    className="inline-block mt-6 px-5 py-2.5 bg-violet-600 text-white text-sm rounded-lg hover:bg-violet-700 transition"
                >
                    Go to Home
                </Link>

            </div>

        </div>
    )
}

export default NotFound