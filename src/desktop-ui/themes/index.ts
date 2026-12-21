import type { DesktopThemeDefinition, DesktopThemeLayout } from "../types"
import { aeroWallpapers, bevelWallpapers, bitmapWallpapers, flatWallpapers } from "./wallpapers"

/** Identity helper that types a theme definition. */
export function defineDesktopTheme(theme: DesktopThemeDefinition): DesktopThemeDefinition {
    return theme
}

export const defaultThemeLayout: DesktopThemeLayout = {
    titleAlign: "left",
    dock: "floating",
    motion: "subtle",
}

/** The library default: cream paper, ink outlines, and hard offset shadows. Its tokens are the base tokens in `styles.css`. */
export const retroTheme = defineDesktopTheme({
    id: "retro",
    label: "Retro",
    description: "Cream paper, ink outlines, and hard shadows.",
    colorSchemes: ["light", "dark"],
    icons: "outline-tile",
})

/** One-bit black and white with dithered patterns and striped title bars. Styles: `themes/bitmap.css`. */
export const bitmapTheme = defineDesktopTheme({
    id: "bitmap",
    label: "1-bit",
    era: "1984",
    description: "One-bit black and white, dithered and striped.",
    colorSchemes: ["light"],
    icons: "pixel",
    layout: { titleAlign: "center", dock: "full-width", motion: "none" },
    wallpapers: bitmapWallpapers,
})

/** Beveled controls in a sixteen-color palette: plum desktop, brick-red title bars. Styles: `themes/bevel.css`. */
export const bevelTheme = defineDesktopTheme({
    id: "bevel",
    label: "Bevel",
    era: "1995",
    description: "Raised and sunken bevels in sixteen colors.",
    colorSchemes: ["light"],
    icons: "pixel",
    layout: { titleAlign: "left", dock: "full-width", motion: "none" },
    wallpapers: bevelWallpapers,
})

/** Glass surfaces, glossy icons, and blue skies. Styles: `themes/aero.css`. */
export const aeroTheme = defineDesktopTheme({
    id: "aero",
    label: "Aero",
    era: "2007",
    description: "Glass, gloss, and blue skies.",
    colorSchemes: ["light"],
    icons: "glossy",
    layout: { motion: "full" },
    wallpapers: aeroWallpapers,
})

/** Solid color blocks, no shadows, type first. Styles: `themes/flat.css`. */
export const flatTheme = defineDesktopTheme({
    id: "flat",
    label: "Flat",
    era: "2013",
    description: "Solid color blocks, no shadows, type first.",
    colorSchemes: ["light", "dark"],
    icons: "flat-tile",
    layout: { titleAlign: "left", dock: "full-width", motion: "subtle" },
    wallpapers: flatWallpapers,
})

/** Every built-in theme, in timeline order. Register the ones you want with `DesktopProvider`'s `themes` prop. */
export const desktopThemes: DesktopThemeDefinition[] = [retroTheme, bitmapTheme, bevelTheme, aeroTheme, flatTheme]

export function findDesktopTheme(
    themes: DesktopThemeDefinition[],
    id: string | null | undefined
): DesktopThemeDefinition | undefined {
    return id == null ? undefined : themes.find((theme) => theme.id === id)
}

export function resolveThemeLayout(theme: DesktopThemeDefinition | undefined): DesktopThemeLayout {
    return { ...defaultThemeLayout, ...theme?.layout }
}
