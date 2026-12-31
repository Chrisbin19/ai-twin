// Save as: src/components/auth/GoogleButton.tsx
import { useCallback, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { toast } from "sonner";
import { useAuth } from "../../auth/useAuth";
import AuthField from "./AuthField";
import { authButton } from "./styles";

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

const MAX_WIDTH = 300;

type Props = {
    allowSignup?: boolean; // true on the register page: creates an account if there is none
};

/** Logs in with Google, or signs up on the register page. Keep it outside other forms: it can show its own. */
function GoogleButton({ allowSignup = false }: Props) {
    // Set when this email already has a password account, which must be confirmed once
    const [credentialToConnect, setCredentialToConnect] = useState<string | null>(null);
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [buttonWidth, setButtonWidth] = useState<number | null>(null);
    const navigate = useNavigate();
    const { setUser } = useAuth();

    // Google draws the button at a fixed pixel width, so measure the space it has on small phones
    const measure = useCallback((el: HTMLDivElement) => {
        const update = () => setButtonWidth(Math.min(MAX_WIDTH, Math.floor(el.clientWidth)));
        update();
        const observer = new ResizeObserver(update);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const logIn = async (credential: string, accountPassword?: string) => {
        setError("");
        setIsSubmitting(true);
        try {
            const res = await fetch("/auth/google", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ credential, password: accountPassword, allow_signup: allowSignup }),
            });
            const data = await res.json().catch(() => null);

            if (res.ok) {
                setUser(data);
                toast.success("Login successful");
                navigate("/");
            } else if (data?.detail === "password_required") {
                setCredentialToConnect(credential);
            } else if (data?.detail === "not_registered") {
                setError("There's no account for this Google account yet. Please create an account first.");
            } else if (data?.detail === "Wrong password") {
                setError("Wrong password");
            } else if (res.status === 409) {
                setError("This email already uses a different login.");
            } else {
                setCredentialToConnect(null);
                setError("Google login didn't work. Please try again.");
            }
        } catch {
            setError("Can't reach the server. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleConnect = (e: FormEvent) => {
        e.preventDefault();
        if (credentialToConnect) void logIn(credentialToConnect, password);
    };

    if (!CLIENT_ID) return null;

    return (
        <div className="mt-4 sm:mt-6 short:mt-3">
            <div className="flex items-center gap-4 text-sm text-muted">
                <span className="h-px flex-1 bg-line" />
                or
                <span className="h-px flex-1 bg-line" />
            </div>

            {credentialToConnect ? (
                <form onSubmit={handleConnect} className="mt-6 flex flex-col gap-5">
                    <p>
                        You already have an account with this email. Enter its password once to connect Google.
                    </p>
                    <AuthField id="connect-password" label="AI Twin password" type="password" autoComplete="current-password" value={password} onChange={setPassword} />
                    <button type="submit" disabled={isSubmitting} className={authButton}>
                        {isSubmitting ? "Connecting…" : "Connect Google"}
                    </button>
                </form>
            ) : (
                <div ref={measure} className="mt-4 sm:mt-6 short:mt-3 min-h-10 flex justify-center">
                    <GoogleOAuthProvider clientId={CLIENT_ID}>
                        {buttonWidth !== null && <GoogleLogin
                            text={allowSignup ? "signup_with" : "signin_with"}
                            size="large"
                            width={String(buttonWidth)}
                            onSuccess={({ credential }) => {
                                if (credential) void logIn(credential);
                                else setError("Google login didn't work. Please try again.");
                            }}
                            onError={() => setError("Google login didn't work. Please try again.")}
                        />}
                    </GoogleOAuthProvider>
                </div>
            )}

            {error && <p role="alert" className="mt-4 font-semibold text-alert">{error}</p>}
        </div>
    );
}

export default GoogleButton;