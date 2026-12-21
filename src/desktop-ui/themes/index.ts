import type { DesktopThemeDefinition, DesktopThemeLayout } from "../types"
import { aeroWallpapers, bitmapWallpapers } from "./wallpapers"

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
    label: "1984",
    era: "1984",
    description: "One-bit black and white, dithered and striped.",
    colorSchemes: ["light"],
    icons: "pixel",
    layout: { titleAlign: "center", dock: "full-width", motion: "none" },
    wallpapers: bitmapWallpapers,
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

/** Every built-in theme. Register the ones you want with `DesktopProvider`'s `themes` prop. */
export const desktopThemes: DesktopThemeDefinition[] = [retroTheme, bitmapTheme, aeroTheme]

export function findDesktopTheme(
    themes: DesktopThemeDefinition[],
    id: string | null | undefined
): DesktopThemeDefinition | undefined {
    return id == null ? undefined : themes.find((theme) => theme.id === id)
}

export function resolveThemeLayout(theme: DesktopThemeDefinition | undefined): DesktopThemeLayout {
    return { ...defaultThemeLayout, ...theme?.layout }
}
