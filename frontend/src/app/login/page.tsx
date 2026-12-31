import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../../auth/useAuth";
import AuthField from "../../components/auth/AuthField";
import AuthHeading from "../../components/auth/AuthHeading";
import GoogleButton from "../../components/auth/GoogleButton";
import { authButton, authLink } from "../../components/auth/styles";

function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();
    const { setUser } = useAuth();

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError("");
        setIsSubmitting(true);
        try {
            const res = await fetch("/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password }),
            });
            if (res.ok) {
                setUser(await res.json());
                toast.success("Login successful");
                navigate("/");
            } else if (res.status === 401) {
                setError("Wrong email or password");
            } else {
                setError("Something went wrong. Please try again.");
            }
        } catch {
            setError("Can't reach the server. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <>
            <AuthHeading title="Log in" intro="Ask a question and get an answer from the clinic's own guides." />

            <form onSubmit={handleSubmit} className="flex flex-col gap-4 sm:gap-5 short:gap-3">
                <AuthField id="email" label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} />
                <AuthField id="password" label="Password" type="password" autoComplete="current-password" value={password} onChange={setPassword} />

                {error && <p role="alert" className="font-semibold text-alert">{error}</p>}

                <button type="submit" disabled={isSubmitting} className={authButton}>
                    {isSubmitting ? "Logging in…" : "Log in"}
                </button>
            </form>

            <GoogleButton />

            <p className="mt-4 sm:mt-6 short:mt-3 text-center text-muted">
                New to AI Twin?{" "}
                <Link to="/register" className={authLink}>
                    Create an account
                </Link>
            </p>
        </>
    );
}

export default LoginPage;