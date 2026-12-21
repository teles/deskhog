import { useDesktop } from "../DesktopContext"
import { resolveWallpaperBackground } from "../wallpapers"
import { DesktopOptionGrid } from "./DesktopOptionGrid"

export interface DesktopWallpaperPickerProps {
    /** Accessible name of the radio group. Defaults to `"Wallpaper"`. */
    label?: string
    /** Show each wallpaper's description under its label. Defaults to `true`. */
    showDescriptions?: boolean
    className?: string
}

/** Lists the active theme's wallpapers as preview cards, drawn in the active color scheme. */
export function DesktopWallpaperPicker({
    label = "Wallpaper",
    showDescriptions = true,
    className,
}: DesktopWallpaperPickerProps) {
    const { colorScheme, setWallpaper, wallpaper, wallpapers } = useDesktop()

    return (
        <DesktopOptionGrid
            className={className}
            label={label}
            onChange={setWallpaper}
            options={wallpapers.map((candidate) => ({
                id: candidate.id,
                label: candidate.label,
                description: showDescriptions ? candidate.description : undefined,
                preview: resolveWallpaperBackground(candidate, colorScheme),
            }))}
            value={wallpaper}
            wide
        />
    )
}
