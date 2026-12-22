import { isValidElement, type CSSProperties } from "react"
import { useDesktopGlyphs } from "../DesktopGlyphContext"
import { toDesktopIconSpec } from "../glyphs"
import type { DesktopIcon } from "../types"

export interface DesktopIconViewProps {
    icon: DesktopIcon | null | undefined
    /** Rendered when `icon` is empty or names a glyph that is not registered. */
    fallback?: DesktopIcon
    /** Glyph size in pixels. */
    size?: number
    /**
     * `"tile"` draws the theme's icon treatment around the glyph (desktop, dock, launcher). `"inline"` draws
     * the glyph alone, in the text color (menus, title bars, lists). Defaults to `"tile"` from 24px up.
     */
    variant?: "tile" | "inline"
    className?: string
}

/** Renders a `DesktopIcon`: a registered glyph in the active theme's treatment, or a React element as is. */
export function DesktopIconView({ icon, fallback, size = 16, variant, className }: DesktopIconViewProps) {
    const glyphs = useDesktopGlyphs()
    const resolvedVariant = variant ?? (size >= 24 ? "tile" : "inline")

    for (const candidate of [icon, fallback]) {
        if (isValidElement(candidate)) return candidate

        const spec = toDesktopIconSpec(candidate)
        const Glyph = spec && glyphs[spec.glyph]
        if (!spec || !Glyph) continue

        const style = {
            "--desktop-icon-size": `${size}px`,
            ...(spec.color ? { "--desktop-icon-color": spec.color } : {}),
        } as CSSProperties
        const tileGlyphSize = Math.round(size * 0.58)

        return (
            <span
                aria-hidden="true"
                className={["desktop-ui__icon", `desktop-ui__icon--${resolvedVariant}`, className]
                    .filter(Boolean)
                    .join(" ")}
                data-glyph={spec.glyph}
                style={style}
            >
                <Glyph aria-hidden size={resolvedVariant === "tile" ? tileGlyphSize : size} />
            </span>
        )
    }

    return null
}
