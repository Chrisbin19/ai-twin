import type { ReactNode } from "react"

type IconProps = { className?: string }

function Icon({ className = "w-5 h-5", children }: IconProps & { children: ReactNode }) {
    return (
        <svg
            viewBox="0 0 24 24"
            className={className}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {children}
        </svg>
    )
}

export const ClockIcon = (props: IconProps) => (
    <Icon {...props}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Icon>
)
export const CalendarIcon = (props: IconProps) => (
    <Icon {...props}><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></Icon>
)
export const ClipboardIcon = (props: IconProps) => (
    <Icon {...props}><rect x="5" y="4.5" width="14" height="16.5" rx="2.5" /><path d="M9 3h6v3H9zM9 11h6M9 15h4" /></Icon>
)
export const DropIcon = (props: IconProps) => (
    <Icon {...props}><path d="M12 3.5s6 6.2 6 10.5a6 6 0 0 1-12 0c0-4.3 6-10.5 6-10.5z" /></Icon>
)
export const PlusIcon = (props: IconProps) => <Icon {...props}><path d="M12 5v14M5 12h14" /></Icon>
export const MenuIcon = (props: IconProps) => <Icon {...props}><path d="M4 7h16M4 12h16M4 17h16" /></Icon>
export const CloseIcon = (props: IconProps) => <Icon {...props}><path d="M6 6l12 12M18 6L6 18" /></Icon>
export const SendIcon = (props: IconProps) => <Icon {...props}><path d="M12 19V5M6 11l6-6 6 6" /></Icon>
export const ArrowDownIcon = (props: IconProps) => <Icon {...props}><path d="M12 5v14M6 13l6 6 6-6" /></Icon>
export const TrashIcon = (props: IconProps) => (
    <Icon {...props}><path d="M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5l1 13.5h9l1-13.5M10 10.5v6M14 10.5v6" /></Icon>
)
export const CopyIcon = (props: IconProps) => (
    <Icon {...props}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h8" /></Icon>
)
export const CheckIcon = (props: IconProps) => <Icon {...props}><path d="M5 12.5l4.5 4.5L19 7.5" /></Icon>
export const RetryIcon = (props: IconProps) => (
    <Icon {...props}><path d="M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6" /></Icon>
)
export const PhoneIcon = (props: IconProps) => (
    <Icon {...props}><path d="M6 3.5h3l1.5 4.5-2 1.5a12 12 0 0 0 6 6l1.5-2 4.5 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5.5a2 2 0 0 1 2-2z" /></Icon>
)
export const LogoutIcon = (props: IconProps) => (
    <Icon {...props}><path d="M14 4H6.5A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20H14M10 12h10M17 9l3 3-3 3" /></Icon>
)
export const StopIcon = ({ className = "w-5 h-5" }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <rect x="7" y="7" width="10" height="10" rx="2" />
    </svg>
)
