import { createContext, useContext } from "react"
import { desktopGlyphs, type DesktopGlyphSet } from "./glyphs"

export const DesktopGlyphContext = createContext<DesktopGlyphSet>(desktopGlyphs)

/** The glyph set registered with the provider, or the built-in set outside one. */
export function useDesktopGlyphs(): DesktopGlyphSet {
    return useContext(DesktopGlyphContext)
}
