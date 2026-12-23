import Rightbar from "../../components/rightbar/rightbar";
import {Link, useNavigate} from "react-router-dom";
import {useState} from "react";

function RegisterPage() {
    const [username,setUsername] = useState("");
    const [email,setEmail] = useState("");
    const [password,setPassword] = useState("");
    const [error,setError] = useState("");
    const navigate = useNavigate();
    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError("");
        const res = await fetch("/auth/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, email, password }),
        });
        if (res.ok) {
            navigate("/");
        } else if (res.status === 409) {
            setError("Username or email already taken");
        } else if (res.status === 422) {
            setError("Username: 3+ letters, numbers or _. Password: 8+ characters.");
        } else {
            setError("Something went wrong. Please try again.");
        }
    }
    return (
        <div className="min-h-screen w-full flex">

            {/* Left Section */}
            <div className="w-full lg:w-2/3 min-h-screen bg-white px-8 md:px-12 lg:px-16 py-8 flex flex-col">

                {/* Logo and Portal */}
                <div className="flex items-center gap-4">

                    <div className="w-10 h-10 bg-gradient-to-br from-violet-600 to-indigo-700 rounded-lg flex items-center justify-center">
                        <div className="w-3 h-3 border-2 border-white rotate-45" />
                    </div>

                    <span className="font-bold text-xl text-gray-900">
                        AI Twin
                    </span>

                </div>

                {/* Login Form */}
                <div className="flex-1 flex items-center justify-center">

                    <div className="w-full max-w-[440px]">

                        <h1 className="text-4xl font-bold text-gray-900 mb-3">
                            Create Your Account
                        </h1>

                        <p className="text-lg text-gray-500 mb-8">
                            Explore our AI twin application
                        </p>

                        <form
                            onSubmit={handleSubmit}
                            className="flex flex-col gap-5"
                        >
                            {/* Name */}
                            <div className="flex flex-col gap-2">

                                <label
                                    htmlFor="username"
                                    className="text-sm font-bold text-gray-800"
                                >
                                    Username
                                </label>

                                <input
                                    id="username"
                                    type="text"
                                    placeholder="your username"
                                    required
                                    className="w-full h-11 px-3 border border-gray-300 rounded-md text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                                    value = {username}
                                    onChange={(e) => setUsername(e.target.value)}
                                />

                            </div>

                            {/* Email */}
                            <div className="flex flex-col gap-2">

                                <label
                                    htmlFor="email"
                                    className="text-sm font-bold text-gray-800"
                                >
                                    Email address
                                </label>

                                <input
                                    id="email"
                                    type="email"
                                    placeholder="you@example.com"
                                    required
                                    className="w-full h-11 px-3 border border-gray-300 rounded-md text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                                    value = {email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />

                            </div>

                            {/* Password */}
                            <div className="flex flex-col gap-2">

                                <label
                                    htmlFor="password"
                                    className="text-sm font-bold text-gray-800"
                                >
                                    Password
                                </label>

                                <input
                                    id="password"
                                    type="password"
                                    placeholder="Enter your password"
                                    required
                                    className="w-full h-11 px-3 border border-gray-300 rounded-md text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                                    value = {password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />

                            </div>

                            {/* Forgot Password */}
                            {/* <div className="flex justify-end -mt-2">

                <a
                  href="#forgot-password"
                  className="text-xs font-medium text-violet-700 hover:text-violet-900"
                >
                  Forgot password?
                </a>

              </div> */}

                            {/* Sign In Button */}
                            {error && <p className="text-sm text-red-600">{error}</p>}
                            <button
                                type="submit"
                                className="w-full h-11 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium rounded-md transition duration-200"
                            >
                                Register
                            </button>

                        </form>

                        {/* Register */}
                        <p className="text-center text-xs text-gray-500 mt-5 flex justify-center gap-[5px]">

                            <span className="text-violet-700 font-medium text-[13px]">
                                Already have an account?
                            </span>

                            <Link className="text-violet-700 font-medium text-[13px]" to="/login">Sign in</Link>

                        </p>

                    </div>
                </div>

                {/* Expert Login */}
                {/* <div className="text-center md:text-left">

                    <p className="text-xs text-gray-500">
                        Are you an expert?{" "}
                        <a
                            href="/login"
                            className="text-violet-700 font-medium hover:underline"
                        >
                            Go to expert sign in
                        </a>
                    </p>

                </div> */}

            </div>

            {/* Right Section */}
            <Rightbar />

        </div>
    );
}

export default RegisterPage;
