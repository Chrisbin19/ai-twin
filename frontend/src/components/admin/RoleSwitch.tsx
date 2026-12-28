import type { AssignableRole } from "../../types/user"

type Props = {
    username: string
    role: AssignableRole
    disabled: boolean
    onChange: (role: AssignableRole) => void
}

const options: { role: AssignableRole; label: string; selected: string }[] = [
    { role: "visitor", label: "Visitor", selected: "bg-line" },
    { role: "expert", label: "Expert", selected: "bg-pine text-white" },
]

/** Two joined buttons. Experts are filled in green, so they stand out down the list. */
function RoleSwitch({ username, role, disabled, onChange }: Props) {
    return (
        <div
            role="group"
            aria-label={`Role of ${username}`}
            className="inline-grid grid-cols-2 w-48 rounded border border-line-strong bg-white"
        >
            {options.map(option => {
                const isSelected = option.role === role
                return (
                    <button
                        key={option.role}
                        type="button"
                        aria-pressed={isSelected}
                        // not disabled, so the button keeps keyboard focus while saving
                        aria-disabled={disabled}
                        onClick={() => !disabled && !isSelected && onChange(option.role)}
                        className={`min-h-11 first:rounded-l-[3px] last:rounded-r-[3px] chat-focus ${
                            isSelected
                                ? `font-semibold ${option.selected}`
                                : `text-muted ${disabled ? "" : "cursor-pointer hover:bg-shade hover:text-ink"}`
                        } ${disabled ? "cursor-wait opacity-70" : ""}`}
                    >
                        {option.label}
                    </button>
                )
            })}
        </div>
    )
}

export default RoleSwitch
