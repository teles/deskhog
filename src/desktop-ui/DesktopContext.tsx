import { createContext, useContext } from "react"
import type {
    DesktopApp,
    DesktopColorScheme,
    DesktopContextMenus,
    DesktopThemeDefinition,
    DesktopThemeLayout,
    DesktopView,
    DesktopFile,
    DesktopFileViewerDefinition,
    DesktopFileViewerMap,
    DesktopWallpaper,
    DesktopWallpaperDefinition,
    DesktopWidget,
    DesktopWindow,
    OpenWindowInput,
    ResolvedDesktopSettings,
} from "./types"

export interface DesktopContextValue {
    apps: DesktopApp[]
    files: DesktopFile[]
    fileViewers: DesktopFileViewerMap
    fileViewerRegistry: DesktopFileViewerDefinition[]
    contextMenus: DesktopContextMenus
    /** Widgets in display order. */
    widgets: DesktopWidget[]
    settings: ResolvedDesktopSettings
    /** Active theme id. */
    theme: string
    /** Active theme definition. */
    activeTheme: DesktopThemeDefinition | undefined
    /** Registered themes, including hidden ones. List them with `listDesktopThemes(themes, theme)`. */
    themes: DesktopThemeDefinition[]
    /** Layout options of the active theme, with defaults applied. */
    layout: DesktopThemeLayout
    /** Active color scheme: the preferred one when the theme supports it, otherwise the theme's default. */
    colorScheme: DesktopColorScheme
    /** Color schemes the active theme supports. */
    colorSchemes: DesktopColorScheme[]
    wallpaper: DesktopWallpaper
    /** Wallpapers offered by the active theme. */
    wallpapers: DesktopWallpaperDefinition[]
    /** The wallpapers a theme offers: its own list, or the provider's when it has none. */
    getThemeWallpapers: (themeId: string) => DesktopWallpaperDefinition[]
    /** The desktop or the website view. Stays `"desktop"` unless `settings.website` is set. */
    view: DesktopView
    setView: (view: DesktopView) => void
    wifiEnabled: boolean
    /** Selects a theme by id. `"light"` and `"dark"` set the color scheme instead, for compatibility. */
    setTheme: (themeId: string) => void
    setColorScheme: (colorScheme: DesktopColorScheme) => void
    /** Selects a wallpaper for the active theme. */
    setWallpaper: (wallpaper: DesktopWallpaper) => void
    setWifiEnabled: (enabled: boolean) => void
    windows: DesktopWindow[]
    focusedWindow?: DesktopWindow
    workspaceRef: React.RefObject<HTMLDivElement>
    activeWindowsPanelOpen: boolean
    setActiveWindowsPanelOpen: (open: boolean) => void
    openWindow: (input: OpenWindowInput) => DesktopWindow | undefined
    openApp: (appId: string, data?: unknown) => DesktopWindow | undefined
    openFile: (fileId: string) => DesktopWindow | undefined
    closeWindow: (windowId: string) => void
    closeAllWindows: () => void
    focusWindow: (windowId: string) => void
    minimizeWindow: (windowId: string) => void
    restoreWindow: (windowId: string) => void
    updateWindow: (windowId: string, updater: (window: DesktopWindow) => DesktopWindow) => void
    setWindowTitle: (windowId: string, title: string) => void
    setWindowData: (windowId: string, data: unknown) => void
    maximizeWindow: (windowId: string) => void
    snapWindow: (windowId: string, side: "left" | "right") => void
    cycleWindow: () => void
    getWorkspaceBounds: () => { width: number; height: number }
}

export const DesktopContext = createContext<DesktopContextValue | undefined>(undefined)

export function useDesktop(): DesktopContextValue {
    const context = useContext(DesktopContext)
    if (!context) {
        throw new Error("useDesktop must be used inside DesktopProvider")
    }

    return context
}
