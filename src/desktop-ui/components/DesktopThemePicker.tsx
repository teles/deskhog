import { useDesktop } from "../DesktopContext"
import { findDesktopTheme, listDesktopThemes } from "../themes"
import type { DesktopThemeDefinition } from "../types"
import { findDesktopWallpaper, resolveWallpaperBackground } from "../wallpapers"
import { DesktopOptionGrid } from "./DesktopOptionGrid"

export interface DesktopThemePickerProps {
    /** Accessible name of the radio group. Defaults to `"Theme"`. */
    label?: string
    /** Show each theme's description under its label. Defaults to `true`. */
    showDescriptions?: boolean
    className?: string
}

/**
 * Lists the registered themes as preview cards and switches between them. Each card shows the theme's
 * wallpaper, its era (or "Default" for the initial theme), label, and description. Hidden themes appear
 * only while active.
 */
export function DesktopThemePicker({ label = "Theme", showDescriptions = true, className }: DesktopThemePickerProps) {
    const { colorScheme, getThemeWallpapers, setTheme, settings, theme, themes, wallpaper } = useDesktop()
    const defaultThemeId = (findDesktopTheme(themes, settings.initialTheme) ?? themes[0])?.id

    const preview = (candidate: DesktopThemeDefinition) => {
        const wallpapers = getThemeWallpapers(candidate.id)
        const shown = (candidate.id === theme && findDesktopWallpaper(wallpapers, wallpaper)) || wallpapers[0]
        const scheme = candidate.colorSchemes.includes(colorScheme) ? colorScheme : candidate.colorSchemes[0]
        return resolveWallpaperBackground(shown, scheme ?? "light")
    }

    return (
        <DesktopOptionGrid
            className={className}
            label={label}
            onChange={setTheme}
            options={listDesktopThemes(themes, theme).map((candidate) => ({
                id: candidate.id,
                label: candidate.label,
                eyebrow: candidate.era ?? (candidate.id === defaultThemeId ? "Default" : undefined),
                description: showDescriptions ? candidate.description : undefined,
                preview: preview(candidate),
            }))}
            value={theme}
        />
    )
}
