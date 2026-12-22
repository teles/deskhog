import { useRef, type KeyboardEvent, type ReactNode } from "react"

export interface DesktopOption {
    id: string
    label: ReactNode
    /** Small text above the label, such as a theme's era. */
    eyebrow?: ReactNode
    description?: ReactNode
    /** CSS background for the preview swatch. */
    preview?: string
}

interface DesktopOptionGridProps {
    label: string
    options: DesktopOption[]
    value: string
    onChange: (id: string) => void
    wide?: boolean
    className?: string
}

const nextKeys: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

/**
 * A radio group of preview cards, shared by the theme and wallpaper pickers. Arrow keys move the selection,
 * Home and End jump to the ends, and only the checked card is in the tab order.
 */
export function DesktopOptionGrid({ label, options, value, onChange, wide, className }: DesktopOptionGridProps) {
    const buttons = useRef<Array<HTMLButtonElement | null>>([])
    const checkedIndex = options.findIndex((option) => option.id === value)
    const tabbableIndex = checkedIndex === -1 ? 0 : checkedIndex

    const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
        let next: number | undefined
        if (event.key in nextKeys) next = (index + nextKeys[event.key] + options.length) % options.length
        if (event.key === "Home") next = 0
        if (event.key === "End") next = options.length - 1
        if (next === undefined) return

        event.preventDefault()
        onChange(options[next].id)
        buttons.current[next]?.focus()
    }

    return (
        <div
            aria-label={label}
            className={["desktop-ui__option-grid", wide && "desktop-ui__option-grid--wide", className]
                .filter(Boolean)
                .join(" ")}
            role="radiogroup"
        >
            {options.map((option, index) => (
                <button
                    aria-checked={option.id === value}
                    className="desktop-ui__option"
                    key={option.id}
                    onClick={() => onChange(option.id)}
                    onKeyDown={(event) => onKeyDown(event, index)}
                    ref={(element) => {
                        buttons.current[index] = element
                    }}
                    role="radio"
                    tabIndex={index === tabbableIndex ? 0 : -1}
                    type="button"
                >
                    <span aria-hidden className="desktop-ui__option-preview" style={{ background: option.preview }} />
                    <span className="desktop-ui__option-text">
                        {option.eyebrow && <span className="desktop-ui__option-eyebrow">{option.eyebrow}</span>}
                        <strong className="desktop-ui__option-label">{option.label}</strong>
                        {option.description && (
                            <span className="desktop-ui__option-description">{option.description}</span>
                        )}
                    </span>
                </button>
            ))}
        </div>
    )
}
