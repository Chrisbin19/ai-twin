import { useState } from "react";

type Props = {
    id: string;
    label: string;
    type?: "text" | "email" | "password";
    autoComplete: string;
    hint?: string;
    value: string;
    onChange: (value: string) => void;
};

// A labelled input. Password fields also get a Show/Hide button.
function AuthField({ id, label, type = "text", autoComplete, hint, value, onChange }: Props) {
    const [isShown, setIsShown] = useState(false);
    const isPassword = type === "password";

    return (
        <div className="relative">
            <label htmlFor={id} className="block mb-1.5 sm:mb-2 short:mb-1 font-semibold">
                {label}
            </label>
            <div className="relative">
                <input
                    id={id}
                    type={isPassword && isShown ? "text" : type}
                    autoComplete={autoComplete}
                    required
                    aria-describedby={hint ? `${id}-hint` : undefined}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className={`w-full h-12 short:h-11 shorter:h-10 pl-3.5 ${isPassword ? "pr-18" : "pr-3.5"} text-base rounded border border-line-strong bg-white outline-none focus:border-pine focus:ring-1 focus:ring-pine`}
                />
                {isPassword && (
                    <button
                        type="button"
                        aria-label={isShown ? "Hide password" : "Show password"}
                        onClick={() => setIsShown((shown) => !shown)}
                        className="absolute inset-y-0.5 right-0.5 px-3.5 rounded text-sm font-semibold cursor-pointer chat-focus"
                    >
                        {isShown ? "Hide" : "Show"}
                    </button>
                )}
            </div>
            {hint && (
                <p id={`${id}-hint`} className="mt-1.5 short:mt-1 shorter:mt-0 shorter:absolute shorter:top-0.5 shorter:right-0 text-sm text-muted">
                    {hint}
                </p>
            )}
        </div>
    );
}

export default AuthField;
