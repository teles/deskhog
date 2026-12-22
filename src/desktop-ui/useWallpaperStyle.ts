import { useMemo, type CSSProperties } from "react"
import { useDesktop } from "./DesktopContext"
import { findDesktopWallpaper, getWallpaperStyle } from "./wallpapers"

/** Inline style that paints the active wallpaper. Spread it on a custom shell root that has the `desktop-ui` class. */
export function useWallpaperStyle(): CSSProperties {
    const { colorScheme, wallpaper, wallpapers } = useDesktop()
    return useMemo(
        () => getWallpaperStyle(findDesktopWallpaper(wallpapers, wallpaper), colorScheme),
        [colorScheme, wallpaper, wallpapers]
    )
}
