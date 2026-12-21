import { useCallback, useEffect, useMemo, useState } from "react"
import { findDesktopTheme, matchDesktopTheme, resolveThemeLayout } from "./themes"
import type {
    DesktopColorScheme,
    DesktopThemeDefinition,
    DesktopThemeLayout,
    DesktopWallpaper,
    DesktopWallpaperDefinition,
    ResolvedDesktopSettings,
} from "./types"
import { findDesktopWallpaper } from "./wallpapers"

type AppearancePreference = "theme" | "colorScheme" | "wallpaper"

const defaultColorSchemes: DesktopColorScheme[] = ["light"]

export function isColorScheme(value: unknown): value is DesktopColorScheme {
    return value === "light" || value === "dark"
}

function isPersisted(settings: ResolvedDesktopSettings, key: AppearancePreference) {
    if (typeof localStorage === "undefined") return false
    if (typeof settings.persistence === "boolean") return settings.persistence
    return settings.persistence[key] ?? false
}

function readStorage(key: string): string | null {
    try {
        return localStorage.getItem(key)
    } catch {
        return null
    }
}

function writeStorage(key: string, value: string) {
    try {
        localStorage.setItem(key, value)
    } catch {
        // Appearance persistence is a convenience; storage failures should never block rendering.
    }
}

export const appearanceStorageKeys = {
    theme: (storageKey: string) => `${storageKey}:theme`,
    colorScheme: (storageKey: string) => `${storageKey}:color-scheme`,
    wallpaper: (storageKey: string, themeId: string) => `${storageKey}:wallpaper:${themeId}`,
    /** Before wallpapers were stored per theme. */
    legacyWallpaper: (storageKey: string) => `${storageKey}:wallpaper`,
}

/** `settings.initialTheme` names a theme, but `"light"` and `"dark"` were color schemes in earlier versions. */
function legacyColorScheme(settings: ResolvedDesktopSettings, themes: DesktopThemeDefinition[]) {
    const value = settings.initialTheme
    return isColorScheme(value) && !findDesktopTheme(themes, value) ? value : undefined
}

/** The URL parameter read when `settings.allowThemeFromUrl` is on. */
export const themeUrlParameter = "theme"

function readThemeFromUrl(settings: ResolvedDesktopSettings, themes: DesktopThemeDefinition[]) {
    if (!settings.allowThemeFromUrl || typeof window === "undefined") return undefined
    return matchDesktopTheme(themes, new URLSearchParams(window.location.search).get(themeUrlParameter))
}

/** Drops the theme parameter once it has been applied, so later choices are not overridden on reload. */
function removeThemeFromUrl() {
    const url = new URL(window.location.href)
    if (!url.searchParams.has(themeUrlParameter)) return
    url.searchParams.delete(themeUrlParameter)
    window.history.replaceState(window.history.state, "", url)
}

function readInitialTheme(settings: ResolvedDesktopSettings, themes: DesktopThemeDefinition[]): string {
    const fromUrl = readThemeFromUrl(settings, themes)
    if (fromUrl) return fromUrl.id

    if (isPersisted(settings, "theme")) {
        const saved = findDesktopTheme(themes, readStorage(appearanceStorageKeys.theme(settings.storageKey)))
        if (saved) return saved.id
    }

    return (findDesktopTheme(themes, settings.initialTheme) ?? themes[0])?.id ?? ""
}

function readInitialColorScheme(
    settings: ResolvedDesktopSettings,
    themes: DesktopThemeDefinition[]
): DesktopColorScheme {
    const initial = legacyColorScheme(settings, themes) ?? settings.initialColorScheme
    if (!isPersisted(settings, "colorScheme")) return initial

    const saved = readStorage(appearanceStorageKeys.colorScheme(settings.storageKey))
    if (isColorScheme(saved)) return saved

    // Earlier versions stored light/dark under the key that now holds the theme id.
    const legacy = readStorage(appearanceStorageKeys.theme(settings.storageKey))
    return isColorScheme(legacy) ? legacy : initial
}

function readStoredWallpaper(settings: ResolvedDesktopSettings, themeId: string): string | null {
    if (!isPersisted(settings, "wallpaper")) return null
    return (
        readStorage(appearanceStorageKeys.wallpaper(settings.storageKey, themeId)) ??
        readStorage(appearanceStorageKeys.legacyWallpaper(settings.storageKey))
    )
}

export interface DesktopAppearance {
    theme: string
    themes: DesktopThemeDefinition[]
    activeTheme: DesktopThemeDefinition | undefined
    layout: DesktopThemeLayout
    colorScheme: DesktopColorScheme
    colorSchemes: DesktopColorScheme[]
    wallpaper: DesktopWallpaper
    wallpapers: DesktopWallpaperDefinition[]
    getThemeWallpapers: (themeId: string) => DesktopWallpaperDefinition[]
    setTheme: (themeId: string) => void
    setColorScheme: (colorScheme: DesktopColorScheme) => void
    setWallpaper: (wallpaper: DesktopWallpaper) => void
}

/**
 * Theme, color scheme, and wallpaper state. The color scheme is a preference: themes that do not support it
 * use their own default, and the preference comes back with the next theme that does. Wallpapers are
 * chosen and stored per theme.
 */
export function useDesktopAppearance(
    settings: ResolvedDesktopSettings,
    themes: DesktopThemeDefinition[],
    fallbackWallpapers: DesktopWallpaperDefinition[]
): DesktopAppearance {
    const [selectedTheme, setSelectedTheme] = useState(() => readInitialTheme(settings, themes))
    const [preferredColorScheme, setPreferredColorScheme] = useState(() => readInitialColorScheme(settings, themes))
    const [chosenWallpapers, setChosenWallpapers] = useState<Record<string, string>>({})

    const activeTheme = findDesktopTheme(themes, selectedTheme) ?? themes[0]
    const theme = activeTheme?.id ?? selectedTheme
    const colorSchemes = activeTheme?.colorSchemes.length ? activeTheme.colorSchemes : defaultColorSchemes
    const colorScheme = colorSchemes.includes(preferredColorScheme) ? preferredColorScheme : colorSchemes[0]
    const getThemeWallpapers = useCallback(
        (themeId: string) => findDesktopTheme(themes, themeId)?.wallpapers ?? fallbackWallpapers,
        [fallbackWallpapers, themes]
    )
    const wallpapers = activeTheme?.wallpapers ?? fallbackWallpapers
    const layout = useMemo(() => resolveThemeLayout(activeTheme), [activeTheme])

    const wallpaper = useMemo(() => {
        const candidates = [chosenWallpapers[theme], readStoredWallpaper(settings, theme), settings.wallpaper]
        for (const candidate of candidates) {
            const match = findDesktopWallpaper(wallpapers, candidate)
            if (match) return match.id
        }
        return wallpapers[0]?.id ?? ""
    }, [chosenWallpapers, settings, theme, wallpapers])

    const setTheme = useCallback(
        (themeId: string) => {
            if (findDesktopTheme(themes, themeId)) {
                setSelectedTheme(themeId)
            } else if (isColorScheme(themeId)) {
                // Compatibility with the light/dark `setTheme` of earlier versions.
                setPreferredColorScheme(themeId)
            }
        },
        [themes]
    )

    const setWallpaper = useCallback(
        (wallpaperId: DesktopWallpaper) => setChosenWallpapers((current) => ({ ...current, [theme]: wallpaperId })),
        [theme]
    )

    useEffect(() => {
        const root = document.documentElement
        root.dataset.desktopTheme = theme
        root.dataset.desktopColorScheme = colorScheme
        root.dataset.desktopIcons = activeTheme?.icons ?? "outline-tile"
        root.dataset.desktopTitleAlign = layout.titleAlign
        root.dataset.desktopDock = layout.dock
        root.dataset.desktopMotion = layout.motion
    }, [activeTheme, colorScheme, layout, theme])

    useEffect(() => {
        if (settings.allowThemeFromUrl) removeThemeFromUrl()
    }, [settings.allowThemeFromUrl])

    useEffect(() => {
        if (isPersisted(settings, "theme") && theme)
            writeStorage(appearanceStorageKeys.theme(settings.storageKey), theme)
    }, [settings, theme])

    useEffect(() => {
        if (!isPersisted(settings, "colorScheme")) return
        writeStorage(appearanceStorageKeys.colorScheme(settings.storageKey), preferredColorScheme)
    }, [preferredColorScheme, settings])

    useEffect(() => {
        if (!isPersisted(settings, "wallpaper") || !chosenWallpapers[theme]) return
        writeStorage(appearanceStorageKeys.wallpaper(settings.storageKey, theme), chosenWallpapers[theme])
    }, [chosenWallpapers, settings, theme])

    return useMemo(
        () => ({
            theme,
            themes,
            activeTheme,
            layout,
            colorScheme,
            colorSchemes,
            wallpaper,
            wallpapers,
            getThemeWallpapers,
            setTheme,
            setColorScheme: setPreferredColorScheme,
            setWallpaper,
        }),
        [
            activeTheme,
            colorScheme,
            colorSchemes,
            getThemeWallpapers,
            layout,
            setTheme,
            setWallpaper,
            theme,
            themes,
            wallpaper,
            wallpapers,
        ]
    )
}
