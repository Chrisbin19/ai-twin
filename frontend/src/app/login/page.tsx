import Rightbar from "../../components/rightbar/rightbar";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { toast } from "sonner"
import {useAuth} from "../../auth/AuthContext";
function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const {setUser} = useAuth();
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    try{
      const res = await fetch("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (res.ok) {
        setUser(await res.json());
        toast.success("Login successful")
        navigate("/")
      } else if(res.status === 401){ 
        setError("Wrong email or password")
      }
      else{

        setError("Something went wrong. Please try again.")
      }
      }
    catch(error){
      console.log(error)
      toast.error("Something went wrong. Please try again.");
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
              Welcome back
            </h1>

            <p className="text-lg text-gray-500 mb-8">
              Sign in to pick up where you left off.
            </p>

            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-5"
            >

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
                  value={email}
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
                  value={password}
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
                Sign in
              </button>

            </form>

            {/* Register */}
            <p className="text-center text-xs text-gray-500 mt-5 flex justify-center gap-[5px]">

              <span className="text-violet-700 font-medium text-[13px]">
                New to AI Twin?{" "}
              </span>

              <Link className="text-violet-700 font-medium text-[13px]" to="/register">Create an account</Link>

            </p>

          </div>
        </div>

        {/* Expert Login */}
        {/* <div className="text-center md:text-left">

          <p className="text-xs text-gray-500">
            Are you an expert?{" "}
            <a
              href="/expert/login"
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

export default LoginPage;
