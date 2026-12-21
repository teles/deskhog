import type { DesktopMenuItem } from "./menuTypes"
import type { DesktopColorScheme, DesktopContextMenuApi } from "./types"

type AppearanceMenuApi = Pick<
    DesktopContextMenuApi,
    | "theme"
    | "themes"
    | "colorScheme"
    | "colorSchemes"
    | "wallpaper"
    | "wallpapers"
    | "setTheme"
    | "setColorScheme"
    | "setWallpaper"
>

const colorSchemeLabels: Record<DesktopColorScheme, string> = { light: "Light", dark: "Dark" }

/**
 * Theme, color scheme, and wallpaper submenus. A submenu is left out when it would offer a single choice:
 * one visible theme, or a theme with one color scheme.
 */
export function getAppearanceMenuItems(desktop: AppearanceMenuApi): DesktopMenuItem[] {
    const visibleThemes = desktop.themes.filter((theme) => !theme.hidden)
    const items: DesktopMenuItem[] = []

    if (visibleThemes.length > 1) {
        items.push({
            type: "submenu",
            label: "Theme",
            icon: "palette",
            items: visibleThemes.map((theme) => ({
                label: theme.era ? `${theme.label} (${theme.era})` : theme.label,
                icon: desktop.theme === theme.id ? "check" : undefined,
                onSelect: () => desktop.setTheme(theme.id),
            })),
        })
    }

    if (desktop.colorSchemes.length > 1) {
        items.push({
            type: "submenu",
            label: "Appearance",
            icon: desktop.colorScheme === "light" ? "sun" : "moon",
            items: desktop.colorSchemes.map((colorScheme) => ({
                label: colorSchemeLabels[colorScheme],
                icon: desktop.colorScheme === colorScheme ? "check" : undefined,
                onSelect: () => desktop.setColorScheme(colorScheme),
            })),
        })
    }

    if (desktop.wallpapers.length > 1) {
        items.push({
            type: "submenu",
            label: "Wallpaper",
            icon: "image",
            items: desktop.wallpapers.map((candidate) => ({
                label: candidate.label,
                icon: desktop.wallpaper === candidate.id ? "check" : undefined,
                onSelect: () => desktop.setWallpaper(candidate.id),
            })),
        })
    }

    return items
}
