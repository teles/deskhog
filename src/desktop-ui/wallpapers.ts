import type { DesktopWallpaper } from "./types"

export interface DesktopWallpaperOption {
    id: DesktopWallpaper
    label: string
}

export const desktopWallpapers: DesktopWallpaperOption[] = [
    { id: "aurora", label: "Aurora" },
    { id: "grid", label: "Grid" },
    { id: "solid", label: "Solid" },
    { id: "sunset", label: "Sunset" },
    { id: "midnight", label: "Midnight" },
    { id: "misty-valley", label: "Misty Valley" },
    { id: "winter-river", label: "Winter River" },
    { id: "fjord-lake", label: "Fjord Lake" },
    { id: "mono-mountain", label: "Mono Mountain" },
]

export function isDesktopWallpaper(value: unknown): value is DesktopWallpaper {
    return typeof value === "string" && desktopWallpapers.some((wallpaper) => wallpaper.id === value)
}
