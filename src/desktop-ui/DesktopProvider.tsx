import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { FcOpenedFolder } from "react-icons/fc"
import { builtInApps } from "./apps"
import { DesktopContext } from "./DesktopContext"
import type {
    DesktopApp,
    DesktopColorScheme,
    DesktopContextMenus,
    DesktopFile,
    DesktopFileInput,
    DesktopFileSource,
    DesktopFileViewerDefinition,
    DesktopFileViewerMap,
    DesktopPersistenceSettings,
    DesktopSettings,
    DesktopWallpaper,
    DesktopWallpaperDefinition,
    DesktopWindow,
    OpenWindowInput,
    ResolvedDesktopSettings,
} from "./types"
import { findFile, normalizeFileTree, resolveFileSource } from "./fileTree"
import { createWindowId, isTypingTarget } from "./utils"
import { desktopWallpapers, findDesktopWallpaper } from "./wallpapers"
import {
    defaultMinSize,
    windowCloseAnimationMs,
    windowReducer,
    type WindowAction,
    type WorkspaceBounds,
} from "./windowReducer"

const defaultPersistence = {
    colorScheme: true,
    wallpaper: true,
    windows: true,
} satisfies DesktopPersistenceSettings

const defaultSettings = {
    title: "Desktop",
    storageKey: "web-desktop-ui",
    initialColorScheme: "light",
    initialTheme: "light",
    wallpaper: "aurora",
    openOnSingleClick: false,
    persistence: defaultPersistence,
} satisfies ResolvedDesktopSettings

const emptyFiles: DesktopFileInput[] = []
const emptyFileViewers: DesktopFileViewerMap = {}
const emptyFileViewerRegistry: DesktopFileViewerDefinition[] = []
const emptyContextMenus: DesktopContextMenus = {}

type PersistedWindowStatus = Exclude<DesktopWindow["status"], "closing">

interface PersistedWindowLayout {
    id: string
    appId: string
    title: string
    data?: unknown
    zIndex: number
    status: PersistedWindowStatus
    position: DesktopWindow["position"]
    size: DesktopWindow["size"]
    previousPosition?: DesktopWindow["previousPosition"]
    previousSize?: DesktopWindow["previousSize"]
    minSize?: DesktopWindow["minSize"]
    maxSize?: DesktopWindow["maxSize"]
    resizable?: boolean
    isMaximized?: boolean
}

type PersistedPreference = "colorScheme" | "wallpaper" | "windows"

function isPersistenceEnabled(settings: ResolvedDesktopSettings, key: PersistedPreference) {
    if (typeof settings.persistence === "boolean") return settings.persistence
    return settings.persistence[key] ?? false
}

function resolveDesktopSettings(settings: DesktopSettings): ResolvedDesktopSettings {
    const persistence =
        typeof settings.persistence === "object"
            ? {
                  ...defaultPersistence,
                  ...settings.persistence,
                  colorScheme:
                      settings.persistence.colorScheme ?? settings.persistence.theme ?? defaultPersistence.colorScheme,
              }
            : (settings.persistence ?? defaultPersistence)
    const initialColorScheme =
        settings.initialColorScheme ?? settings.initialTheme ?? defaultSettings.initialColorScheme

    return {
        ...defaultSettings,
        ...settings,
        initialColorScheme,
        initialTheme: initialColorScheme,
        persistence,
    }
}

function isColorScheme(value: unknown): value is DesktopColorScheme {
    return value === "light" || value === "dark"
}

function getColorSchemeStorageKey(settings: ResolvedDesktopSettings) {
    return `${settings.storageKey}:color-scheme`
}

/** Before color schemes had their own key, light/dark was stored under `:theme`. */
function getLegacyColorSchemeStorageKey(settings: ResolvedDesktopSettings) {
    return `${settings.storageKey}:theme`
}

function getWallpaperStorageKey(settings: ResolvedDesktopSettings) {
    return `${settings.storageKey}:wallpaper`
}

function getWindowLayoutStorageKey(settings: ResolvedDesktopSettings) {
    return `${settings.storageKey}:windows`
}

function readPersistedColorScheme(settings: ResolvedDesktopSettings): DesktopColorScheme {
    if (!isPersistenceEnabled(settings, "colorScheme") || typeof localStorage === "undefined") {
        return settings.initialColorScheme
    }

    try {
        const saved = localStorage.getItem(getColorSchemeStorageKey(settings))
        if (isColorScheme(saved)) return saved

        const legacy = localStorage.getItem(getLegacyColorSchemeStorageKey(settings))
        return isColorScheme(legacy) ? legacy : settings.initialColorScheme
    } catch {
        return settings.initialColorScheme
    }
}

function readPersistedWallpaper(settings: ResolvedDesktopSettings, wallpapers: DesktopWallpaperDefinition[]) {
    if (!isPersistenceEnabled(settings, "wallpaper") || typeof localStorage === "undefined") return settings.wallpaper

    try {
        const saved = localStorage.getItem(getWallpaperStorageKey(settings))
        return findDesktopWallpaper(wallpapers, saved)?.id ?? settings.wallpaper
    } catch {
        return settings.wallpaper
    }
}

function toSerializableData(data: unknown): unknown {
    if (data == null) return data
    try {
        return JSON.parse(JSON.stringify(data))
    } catch {
        return undefined
    }
}

function getPersistedWindowIcon(window: PersistedWindowLayout, app: DesktopApp, files: DesktopFile[]) {
    const data = window.data && typeof window.data === "object" ? (window.data as Record<string, unknown>) : undefined
    const fileId = typeof data?.fileId === "string" ? data.fileId : undefined
    const folderId = typeof data?.folderId === "string" ? data.folderId : undefined
    const file = findFile(files, fileId || folderId || "")
    return file?.icon || app.icon
}

function revivePersistedWindows(
    layouts: PersistedWindowLayout[],
    appMap: Map<string, DesktopApp>,
    files: DesktopFile[],
    bounds: WorkspaceBounds
): DesktopWindow[] {
    return layouts.flatMap((layout, index) => {
        const app = appMap.get(layout.appId)
        if (!app) return []

        return [
            {
                id: layout.id,
                appId: layout.appId,
                title: layout.title || app.name,
                icon: getPersistedWindowIcon(layout, app, files),
                data: layout.data,
                zIndex: layout.zIndex || index + 1,
                status: layout.status === "minimized" ? "minimized" : "open",
                position: {
                    x: Math.max(0, Math.min(layout.position?.x ?? 0, bounds.width - 120)),
                    y: Math.max(0, Math.min(layout.position?.y ?? 0, bounds.height - 44)),
                },
                size: {
                    width: Math.min(layout.size?.width ?? app.defaultSize?.width ?? 760, bounds.width),
                    height: Math.min(layout.size?.height ?? app.defaultSize?.height ?? 520, bounds.height),
                },
                previousPosition: layout.previousPosition,
                previousSize: layout.previousSize,
                minSize: app.minSize || layout.minSize || defaultMinSize,
                maxSize: app.maxSize || layout.maxSize,
                resizable: app.resizable ?? layout.resizable ?? true,
                isMaximized: layout.isMaximized ?? false,
            },
        ]
    })
}

function serializeWindowLayout(windows: DesktopWindow[]): PersistedWindowLayout[] {
    return windows
        .filter((window) => window.status !== "closing")
        .map((window) => ({
            id: window.id,
            appId: window.appId,
            title: window.title,
            data: toSerializableData(window.data),
            zIndex: window.zIndex,
            status: window.status as PersistedWindowStatus,
            position: window.position,
            size: window.size,
            previousPosition: window.previousPosition,
            previousSize: window.previousSize,
            minSize: window.minSize,
            maxSize: window.maxSize,
            resizable: window.resizable,
            isMaximized: window.isMaximized,
        }))
}

export interface DesktopProviderProps {
    children: React.ReactNode
    apps?: DesktopApp[]
    files?: DesktopFileInput[]
    fileSource?: DesktopFileSource
    fileViewers?: DesktopFileViewerMap
    fileViewerRegistry?: DesktopFileViewerDefinition[]
    contextMenus?: DesktopContextMenus
    /** Wallpapers visitors can choose from. Defaults to the built-in `desktopWallpapers`. */
    wallpapers?: DesktopWallpaperDefinition[]
    settings?: DesktopSettings
}

export function DesktopProvider({
    children,
    apps = [],
    files = emptyFiles,
    fileSource,
    fileViewers = emptyFileViewers,
    fileViewerRegistry = emptyFileViewerRegistry,
    contextMenus = emptyContextMenus,
    wallpapers = desktopWallpapers,
    settings = {},
}: DesktopProviderProps) {
    const resolvedSettings = useMemo(() => resolveDesktopSettings(settings), [settings])
    const workspaceRef = useRef<HTMLDivElement>(null)
    const [colorScheme, setColorScheme] = useState<DesktopColorScheme>(() => readPersistedColorScheme(resolvedSettings))
    const [selectedWallpaper, setWallpaper] = useState<DesktopWallpaper>(() =>
        readPersistedWallpaper(resolvedSettings, wallpapers)
    )
    // Falls back to the first registered wallpaper when the selected id is not registered.
    const wallpaper = (findDesktopWallpaper(wallpapers, selectedWallpaper) ?? wallpapers[0])?.id ?? selectedWallpaper
    const [wifiEnabled, setWifiEnabled] = useState(true)
    const [windows, setWindows] = useState<DesktopWindow[]>([])
    const windowsRef = useRef(windows)
    // Reduced eagerly instead of with `useReducer` so callers like `openWindow` can read the
    // resulting state synchronously, including several dispatches within the same event.
    const dispatch = useCallback((action: WindowAction) => {
        windowsRef.current = windowReducer(windowsRef.current, action)
        setWindows(windowsRef.current)
    }, [])
    const [activeWindowsPanelOpen, setActiveWindowsPanelOpen] = useState(false)
    const [resolvedFiles, setResolvedFiles] = useState<DesktopFile[]>(() => normalizeFileTree(files))
    const closeTimersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>())
    const windowLayoutHydratedRef = useRef(false)

    const allApps = useMemo(() => [...builtInApps, ...apps], [apps])
    const appMap = useMemo(() => new Map(allApps.map((app) => [app.id, app])), [allApps])

    const getWorkspaceBounds = useCallback((): WorkspaceBounds => {
        const bounds = workspaceRef.current?.getBoundingClientRect()
        if (bounds) {
            return { width: bounds.width, height: bounds.height }
        }

        if (typeof window === "undefined") return { width: 1200, height: 760 }
        return { width: window.innerWidth, height: Math.max(360, window.innerHeight - 42) }
    }, [])

    const focusedWindow = useMemo(() => {
        return windows
            .filter((window) => window.status === "open")
            .reduce<DesktopWindow | undefined>(
                (highest, current) => (current.zIndex > (highest?.zIndex ?? -1) ? current : highest),
                undefined
            )
    }, [windows])

    const openWindow = useCallback(
        (input: OpenWindowInput) => {
            const app = appMap.get(input.appId)
            if (!app) {
                console.warn(`Desktop app "${input.appId}" is not registered.`)
                return undefined
            }

            const id = createWindowId(input.appId)
            dispatch({ type: "open", id, input, app, bounds: getWorkspaceBounds() })

            // A single-instance app focuses its existing window instead of creating `id`.
            const nextWindows = windowsRef.current
            return (
                nextWindows.find((window) => window.id === id) ??
                nextWindows.find((window) => window.appId === app.id && window.status !== "closing")
            )
        },
        [appMap, dispatch, getWorkspaceBounds]
    )

    const openApp = useCallback((appId: string, data?: unknown) => openWindow({ appId, data }), [openWindow])

    const openFile = useCallback(
        (fileId: string) => {
            const file = findFile(resolvedFiles, fileId)
            if (!file) return undefined

            if (file.kind === "folder") {
                return openWindow({
                    appId: "file-explorer",
                    title: file.name,
                    data: { folderId: file.id },
                    icon: file.icon || <FcOpenedFolder size={18} />,
                })
            }

            return openWindow({
                appId: "file-viewer",
                title: file.name,
                data: { fileId: file.id },
                icon: file.icon,
            })
        },
        [openWindow, resolvedFiles]
    )

    const scheduleWindowRemoval = useCallback((id: string) => {
        if (closeTimersRef.current.has(id)) return

        const timer = setTimeout(() => {
            closeTimersRef.current.delete(id)
            dispatch({ type: "remove", id })
        }, windowCloseAnimationMs)

        closeTimersRef.current.set(id, timer)
    }, [])

    const closeWindow = useCallback(
        (id: string) => {
            dispatch({ type: "close", id })
            scheduleWindowRemoval(id)
        },
        [scheduleWindowRemoval]
    )
    const closeAllWindows = useCallback(() => {
        dispatch({ type: "closeAll" })
        windows.forEach((window) => scheduleWindowRemoval(window.id))
    }, [scheduleWindowRemoval, windows])
    const focusWindow = useCallback((id: string) => dispatch({ type: "focus", id }), [])
    const restoreWindow = useCallback((id: string) => dispatch({ type: "focus", id }), [])
    const minimizeWindow = useCallback((id: string) => dispatch({ type: "minimize", id }), [])
    const updateWindow = useCallback(
        (id: string, updater: (window: DesktopWindow) => DesktopWindow) => dispatch({ type: "update", id, updater }),
        []
    )
    const setWindowTitle = useCallback((id: string, title: string) => dispatch({ type: "setTitle", id, title }), [])
    const setWindowData = useCallback((id: string, data: unknown) => dispatch({ type: "setData", id, data }), [])
    const maximizeWindow = useCallback(
        (id: string) => dispatch({ type: "maximize", id, bounds: getWorkspaceBounds() }),
        [getWorkspaceBounds]
    )
    const snapWindow = useCallback(
        (id: string, side: "left" | "right") => dispatch({ type: "snap", id, side, bounds: getWorkspaceBounds() }),
        [getWorkspaceBounds]
    )
    const cycleWindow = useCallback(() => dispatch({ type: "cycle" }), [])

    useEffect(() => {
        document.documentElement.dataset.desktopColorScheme = colorScheme
        if (isPersistenceEnabled(resolvedSettings, "colorScheme")) {
            try {
                localStorage.setItem(getColorSchemeStorageKey(resolvedSettings), colorScheme)
                const legacyKey = getLegacyColorSchemeStorageKey(resolvedSettings)
                if (isColorScheme(localStorage.getItem(legacyKey))) localStorage.removeItem(legacyKey)
            } catch {
                // Color scheme persistence should never block rendering.
            }
        }
    }, [colorScheme, resolvedSettings])

    useEffect(() => {
        if (isPersistenceEnabled(resolvedSettings, "wallpaper")) {
            try {
                localStorage.setItem(getWallpaperStorageKey(resolvedSettings), wallpaper)
            } catch {
                // Wallpaper persistence should not block rendering.
            }
        }
    }, [resolvedSettings, wallpaper])

    useEffect(() => {
        if (!isPersistenceEnabled(resolvedSettings, "windows") || windowLayoutHydratedRef.current) return
        windowLayoutHydratedRef.current = true

        try {
            const saved = localStorage.getItem(getWindowLayoutStorageKey(resolvedSettings))
            if (!saved) return

            const layouts = JSON.parse(saved) as PersistedWindowLayout[]
            if (!Array.isArray(layouts) || layouts.length === 0) return

            dispatch({
                type: "restoreLayout",
                windows: revivePersistedWindows(layouts, appMap, resolvedFiles, getWorkspaceBounds()),
                bounds: getWorkspaceBounds(),
            })
        } catch {
            // Ignore malformed or incompatible saved layouts.
        }
    }, [appMap, getWorkspaceBounds, resolvedFiles, resolvedSettings])

    useEffect(() => {
        if (!isPersistenceEnabled(resolvedSettings, "windows") || !windowLayoutHydratedRef.current) return

        try {
            localStorage.setItem(
                getWindowLayoutStorageKey(resolvedSettings),
                JSON.stringify(serializeWindowLayout(windows))
            )
        } catch {
            // Layout persistence is a convenience; storage failures should be silent.
        }
    }, [resolvedSettings, windows])

    useEffect(() => {
        const timers = closeTimersRef.current
        return () => {
            timers.forEach((timer) => clearTimeout(timer))
            timers.clear()
        }
    }, [])

    useEffect(() => {
        let isCurrent = true
        const source = fileSource || files

        resolveFileSource(source)
            .then((nextFiles) => {
                if (isCurrent) setResolvedFiles(nextFiles)
            })
            .catch((error) => {
                console.error("Failed to load desktop files.", error)
                if (isCurrent) setResolvedFiles([])
            })

        return () => {
            isCurrent = false
        }
    }, [fileSource, files])

    // Keep windows in bounds when the workspace is resized.
    useEffect(() => {
        const node = workspaceRef.current
        if (!node || typeof ResizeObserver === "undefined") return

        let frame = 0
        const observer = new ResizeObserver(() => {
            cancelAnimationFrame(frame)
            frame = requestAnimationFrame(() => {
                const bounds = getWorkspaceBounds()
                if (bounds.width > 0 && bounds.height > 0) {
                    dispatch({ type: "rebound", bounds })
                }
            })
        })

        observer.observe(node)
        return () => {
            cancelAnimationFrame(frame)
            observer.disconnect()
        }
    }, [getWorkspaceBounds])

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (isTypingTarget(event.target)) return

            if (event.key === "Escape" && activeWindowsPanelOpen) {
                event.preventDefault()
                setActiveWindowsPanelOpen(false)
                return
            }

            if (!event.shiftKey) return

            if (event.key === "<") {
                event.preventDefault()
                setActiveWindowsPanelOpen(true)
            }

            if (event.key === ">") {
                event.preventDefault()
                cycleWindow()
            }

            if (!focusedWindow) return

            if (event.key.toLowerCase() === "w") {
                event.preventDefault()
                closeWindow(focusedWindow.id)
            }
            if (event.key === "ArrowLeft") {
                event.preventDefault()
                snapWindow(focusedWindow.id, "left")
            }
            if (event.key === "ArrowRight") {
                event.preventDefault()
                snapWindow(focusedWindow.id, "right")
            }
            if (event.key === "ArrowUp") {
                event.preventDefault()
                maximizeWindow(focusedWindow.id)
            }
            if (event.key === "ArrowDown") {
                event.preventDefault()
                minimizeWindow(focusedWindow.id)
            }
        }

        document.addEventListener("keydown", onKeyDown)
        return () => document.removeEventListener("keydown", onKeyDown)
    }, [activeWindowsPanelOpen, closeWindow, cycleWindow, focusedWindow, maximizeWindow, minimizeWindow, snapWindow])

    const value = useMemo(
        () => ({
            apps: allApps,
            files: resolvedFiles,
            fileViewers,
            fileViewerRegistry,
            contextMenus,
            settings: { ...resolvedSettings, wallpaper },
            colorScheme,
            theme: colorScheme,
            wallpaper,
            wallpapers,
            wifiEnabled,
            setColorScheme,
            setTheme: setColorScheme,
            setWallpaper,
            setWifiEnabled,
            windows,
            focusedWindow,
            workspaceRef,
            activeWindowsPanelOpen,
            setActiveWindowsPanelOpen,
            openWindow,
            openApp,
            openFile,
            closeWindow,
            closeAllWindows,
            focusWindow,
            minimizeWindow,
            restoreWindow,
            updateWindow,
            setWindowTitle,
            setWindowData,
            maximizeWindow,
            snapWindow,
            cycleWindow,
            getWorkspaceBounds,
        }),
        [
            activeWindowsPanelOpen,
            allApps,
            closeAllWindows,
            closeWindow,
            contextMenus,
            fileViewerRegistry,
            cycleWindow,
            focusWindow,
            focusedWindow,
            fileViewers,
            getWorkspaceBounds,
            maximizeWindow,
            minimizeWindow,
            openApp,
            openFile,
            openWindow,
            resolvedFiles,
            resolvedSettings,
            restoreWindow,
            setWindowData,
            setWindowTitle,
            wifiEnabled,
            wallpaper,
            snapWindow,
            colorScheme,
            updateWindow,
            wallpapers,
            windows,
        ]
    )

    return <DesktopContext.Provider value={value}>{children}</DesktopContext.Provider>
}
