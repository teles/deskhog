import { createContext, useContext } from "react"
import type {
    DesktopApp,
    DesktopColorScheme,
    DesktopContextMenus,
    DesktopFile,
    DesktopFileViewerDefinition,
    DesktopFileViewerMap,
    DesktopWallpaper,
    DesktopWallpaperDefinition,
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
    settings: ResolvedDesktopSettings
    colorScheme: DesktopColorScheme
    /** @deprecated Use `colorScheme`. In the next minor version `theme` becomes the active theme id. */
    theme: DesktopColorScheme
    wallpaper: DesktopWallpaper
    /** Wallpapers registered with the provider. */
    wallpapers: DesktopWallpaperDefinition[]
    wifiEnabled: boolean
    setColorScheme: (colorScheme: DesktopColorScheme) => void
    /** @deprecated Use `setColorScheme`. In the next minor version `setTheme` selects a theme by id. */
    setTheme: (colorScheme: DesktopColorScheme) => void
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
