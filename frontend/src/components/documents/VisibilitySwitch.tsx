import type { Visibility } from "../../services/documents"

type Props = {
    documentName: string
    visibility: Visibility
    disabled: boolean
    onChange: (visibility: Visibility) => void
}

const options: { value: Visibility; label: string; selected: string }[] = [
    { value: "PRIVATE", label: "Private", selected: "bg-line" },
    { value: "PUBLIC", label: "Public", selected: "bg-pine text-white" },
]

/** Two joined buttons, like RoleSwitch. Public is filled in green, so it stands out down the list. */
function VisibilitySwitch({ documentName, visibility, disabled, onChange }: Props) {
    return (
        <div
            role="group"
            aria-label={`Visibility of ${documentName}`}
            className="inline-grid grid-cols-2 w-48 rounded border border-line-strong bg-white"
        >
            {options.map(option => {
                const isSelected = option.value === visibility
                return (
                    <button
                        key={option.value}
                        type="button"
                        aria-pressed={isSelected}
                        // not disabled, so the button keeps keyboard focus while saving
                        aria-disabled={disabled}
                        onClick={() => !disabled && !isSelected && onChange(option.value)}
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

export default VisibilitySwitch
