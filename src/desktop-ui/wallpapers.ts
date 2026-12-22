import type { CSSProperties } from "react"
import type { BuiltInDesktopWallpaper, DesktopColorScheme, DesktopWallpaper, DesktopWallpaperDefinition } from "./types"

/** @deprecated Use `DesktopWallpaperDefinition`. */
export type DesktopWallpaperOption = DesktopWallpaperDefinition

/** Wraps an SVG document as a CSS `url()` value. */
export function svgDataUrl(svg: string): string {
    return `url("data:image/svg+xml,${encodeURIComponent(svg.replace(/\s+/g, " ").trim())}")`
}

function hills(colors: { sky: string; sun: string; bird: string; far: string; mid: string; near: string }) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">
        <rect width="1600" height="1000" fill="${colors.sky}"/>
        <circle cx="560" cy="330" r="92" fill="${colors.sun}"/>
        <g fill="none" stroke="${colors.bird}" stroke-width="3" stroke-linecap="round">
            <path d="M760 250q16-13 32 0q16-13 32 0"/>
            <path d="M860 300q12-10 24 0q12-10 24 0"/>
            <path d="M700 330q10-8 20 0q10-8 20 0"/>
        </g>
        <path d="M0 720C220 650 430 660 640 705S1010 765 1220 700S1500 650 1600 665V1000H0Z" fill="${colors.far}"/>
        <path d="M0 805C270 745 520 765 770 815S1190 865 1600 785V1000H0Z" fill="${colors.mid}"/>
        <path d="M0 890C310 840 630 858 910 905S1360 945 1600 885V1000H0Z" fill="${colors.near}"/>
    </svg>`
    return `${svgDataUrl(svg)} center bottom / cover no-repeat, ${colors.sky}`
}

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
        id: "hills",
        label: "Hills",
        description: "Paper landscape with a low sun.",
        background: {
            light: hills({
                sky: "#f4f0e6",
                sun: "#ecc47c",
                bird: "#6b6455",
                far: "#e8ddc4",
                mid: "#d3c49f",
                near: "#aeb08c",
            }),
            dark: hills({
                sky: "#1d1c19",
                sun: "#d9cfb4",
                bird: "#8b8472",
                far: "#2b2924",
                mid: "#38352d",
                near: "#434635",
            }),
        },
    },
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
