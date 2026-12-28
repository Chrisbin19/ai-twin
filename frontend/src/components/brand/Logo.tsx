type Props = { onDark?: boolean }

/** One speech bubble in two matching halves: the expert and their twin. */
function Logo({ onDark = false }: Props) {
    return (
        <span className="flex items-center gap-2.5 text-xl font-bold leading-none tracking-[-0.025em] whitespace-nowrap">
            {/* moved down a little, so the bubble and not its tail lines up with the name */}
            <svg viewBox="0 0 30 30" className="relative top-[3px] size-7 shrink-0" aria-hidden="true">
                <path d="M15 0H5a5 5 0 0 0-5 5v14a5 5 0 0 0 5 5h1v6l7-6h2z" fill={onDark ? "#fff" : "var(--color-pine)"} />
                <path d="M15 0h10a5 5 0 0 1 5 5v14a5 5 0 0 1-5 5H15z" fill="var(--color-marker)" />
            </svg>
            AI Twin
        </span>
    )
}

export default Logo
