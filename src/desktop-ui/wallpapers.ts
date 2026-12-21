import type { CSSProperties } from "react"
import type { BuiltInDesktopWallpaper, DesktopColorScheme, DesktopWallpaper, DesktopWallpaperDefinition } from "./types"

/** @deprecated Use `DesktopWallpaperDefinition`. */
export type DesktopWallpaperOption = DesktopWallpaperDefinition

/**
 * Photo wallpapers keep their image URLs in `styles.css` (`--desktop-wallpaper-image-*`), so the
 * bundler that processes the stylesheet resolves and fingerprints them.
 */
function photo(image: string, position: string) {
    return `var(--desktop-wallpaper-image-${image}) ${position} / cover no-repeat, var(--desktop-bg)`
}

/** Wallpapers shipped with the library. Pass your own list to `DesktopProvider` to replace or extend it. */
export const desktopWallpapers: DesktopWallpaperDefinition[] = [
    {
        id: "aurora",
        label: "Aurora",
        description: "Soft desktop wash with a subtle grid.",
        background: {
            light: "linear-gradient(135deg, rgba(255, 255, 252, 0.84), rgba(224, 234, 229, 0.84)), repeating-linear-gradient(0deg, rgba(37, 40, 34, 0.045) 0 1px, transparent 1px 24px), repeating-linear-gradient(90deg, rgba(37, 40, 34, 0.04) 0 1px, transparent 1px 24px), #e9ece7",
            dark: "linear-gradient(135deg, rgba(18, 21, 17, 0.94), rgba(31, 37, 31, 0.92)), repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.045) 0 1px, transparent 1px 24px), repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.035) 0 1px, transparent 1px 24px), #171a16",
        },
    },
    {
        id: "grid",
        label: "Grid",
        description: "Clean alignment grid for a more technical desktop.",
        background:
            "linear-gradient(var(--desktop-border) 1px, transparent 1px) 0 0 / 28px 28px, linear-gradient(90deg, var(--desktop-border) 1px, transparent 1px) 0 0 / 28px 28px, var(--desktop-bg)",
    },
    {
        id: "solid",
        label: "Solid",
        description: "Quiet flat background.",
        background: "var(--desktop-bg)",
    },
    {
        id: "sunset",
        label: "Sunset",
        description: "Warm gradient with soft color blooms.",
        background: {
            light: "radial-gradient(circle at 18% 18%, rgba(251, 191, 36, 0.48), transparent 28%), radial-gradient(circle at 82% 22%, rgba(244, 114, 182, 0.34), transparent 30%), linear-gradient(135deg, #fff7ed 0%, #fde68a 42%, #c7d2fe 100%)",
            dark: "radial-gradient(circle at 18% 18%, rgba(251, 146, 60, 0.32), transparent 28%), radial-gradient(circle at 82% 22%, rgba(168, 85, 247, 0.26), transparent 30%), linear-gradient(135deg, #28160d 0%, #4c1d18 42%, #111827 100%)",
        },
    },
    {
        id: "midnight",
        label: "Midnight",
        description: "Darker glassy blue workspace.",
        background:
            "radial-gradient(circle at 22% 16%, rgba(94, 234, 212, 0.24), transparent 24%), radial-gradient(circle at 82% 72%, rgba(96, 165, 250, 0.24), transparent 32%), linear-gradient(135deg, #0b1120, #111827 52%, #172554)",
    },
    {
        id: "misty-valley",
        label: "Misty Valley",
        description: "Foggy green valley cropped for desktop screens.",
        background: photo("misty-valley", "center 46%"),
    },
    {
        id: "winter-river",
        label: "Winter River",
        description: "Snowy forest river with a calm horizontal composition.",
        background: photo("winter-river", "center"),
    },
    {
        id: "fjord-lake",
        label: "Fjord Lake",
        description: "Cold lake and mountain scene for a classic desktop feel.",
        background: photo("fjord-lake", "center"),
    },
    {
        id: "mono-mountain",
        label: "Mono Mountain",
        description: "Grayscale mountain wallpaper with minimal contrast.",
        background: photo("mono-mountain", "center 48%"),
    },
]

/** Identity helper that types a wallpaper definition. */
export function defineDesktopWallpaper(wallpaper: DesktopWallpaperDefinition): DesktopWallpaperDefinition {
    return wallpaper
}

/** True for the ids of the built-in wallpapers. Registered wallpapers are checked with `findDesktopWallpaper`. */
export function isDesktopWallpaper(value: unknown): value is BuiltInDesktopWallpaper {
    return typeof value === "string" && desktopWallpapers.some((wallpaper) => wallpaper.id === value)
}

export function findDesktopWallpaper(
    wallpapers: DesktopWallpaperDefinition[],
    id: DesktopWallpaper | null | undefined
): DesktopWallpaperDefinition | undefined {
    return id == null ? undefined : wallpapers.find((wallpaper) => wallpaper.id === id)
}

export function resolveWallpaperBackground(
    wallpaper: DesktopWallpaperDefinition | undefined,
    colorScheme: DesktopColorScheme
): string | undefined {
    if (!wallpaper) return undefined
    return typeof wallpaper.background === "string" ? wallpaper.background : wallpaper.background[colorScheme]
}

/** Inline style that paints a wallpaper on an element styled by `.desktop-ui`. */
export function getWallpaperStyle(
    wallpaper: DesktopWallpaperDefinition | undefined,
    colorScheme: DesktopColorScheme
): CSSProperties {
    const background = resolveWallpaperBackground(wallpaper, colorScheme)
    return background ? ({ "--desktop-wallpaper": background } as CSSProperties) : {}
}
