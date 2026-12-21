import type { CSSProperties } from "react"
import { useDesktop } from "../DesktopContext"
import type { DesktopWidget } from "../types"
import { DesktopIconView } from "./DesktopIconView"

export interface DesktopWidgetFrameProps {
    widget: DesktopWidget
    className?: string
    style?: CSSProperties
}

/**
 * The chrome around a widget: a title bar styled like an inactive window, with an optional action, and the
 * widget's content. The size class (`desktop-ui__widget--small|medium|large`) sets how many cells it spans.
 */
export function DesktopWidgetFrame({ widget, className, style }: DesktopWidgetFrameProps) {
    const desktop = useDesktop()
    const Component = widget.component
    const size = widget.size ?? "small"

    return (
        <section
            aria-label={widget.title}
            className={["desktop-ui__widget", `desktop-ui__widget--${size}`, className].filter(Boolean).join(" ")}
            data-widget-id={widget.id}
            style={style}
        >
            <header className="desktop-ui__widget-titlebar">
                <span className="desktop-ui__widget-title">
                    {widget.icon && <DesktopIconView icon={widget.icon} size={14} variant="inline" />}
                    <strong>{widget.title}</strong>
                </span>
                {widget.action && (
                    <button
                        aria-label={`${widget.action.label}: ${widget.title}`}
                        className="desktop-ui__widget-action"
                        onClick={() => widget.action?.onSelect(desktop)}
                        type="button"
                    >
                        {widget.action.label}
                    </button>
                )}
            </header>
            <div className="desktop-ui__widget-body">
                <Component widgetId={widget.id} />
            </div>
        </section>
    )
}
