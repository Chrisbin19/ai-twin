import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthField from "../../components/auth/AuthField";
import AuthHeading from "../../components/auth/AuthHeading";
import GoogleButton from "../../components/auth/GoogleButton";
import { authButton, authLink } from "../../components/auth/styles";

function RegisterPage() {
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError("");
        setIsSubmitting(true);
        try {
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
        } catch {
            setError("Can't reach the server. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <>
            <AuthHeading title="Create your account" intro="Ask a question and get an answer from the clinic's own guides." />

            <form onSubmit={handleSubmit} className="flex flex-col gap-4 sm:gap-5 short:gap-3">
                <AuthField id="username" label="Username" autoComplete="username" hint="3 or more letters, numbers or _" value={username} onChange={setUsername} />
                <AuthField id="email" label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} />
                <AuthField id="password" label="Password" type="password" autoComplete="new-password" hint="8 or more characters" value={password} onChange={setPassword} />

                {error && <p role="alert" className="font-semibold text-alert">{error}</p>}

                <button type="submit" disabled={isSubmitting} className={authButton}>
                    {isSubmitting ? "Creating account…" : "Create account"}
                </button>
            </form>

            <GoogleButton allowSignup />

            <p className="mt-4 sm:mt-6 short:mt-3 text-center text-muted">
                Already have an account?{" "}
                <Link to="/login" className={authLink}>
                    Log in
                </Link>
            </p>
        </>
    );
}

export default RegisterPage;