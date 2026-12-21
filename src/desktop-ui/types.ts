import type { ComponentType, ReactNode } from "react"
import type { DesktopMenuItem } from "./menuTypes"

export type DesktopFileKind = "folder" | "text" | "markdown" | "image" | "pdf" | "audio" | "video" | "url" | "component"
export type DesktopWallpaper =
    | "aurora"
    | "grid"
    | "solid"
    | "sunset"
    | "midnight"
    | "misty-valley"
    | "winter-river"
    | "fjord-lake"
    | "mono-mountain"

export interface DesktopFileComponentProps {
    file: DesktopFile
    windowId: string
}

export interface DesktopFile {
    id: string
    name: string
    kind: DesktopFileKind
    icon?: ReactNode
    showOnDesktop?: boolean
    content?: string
    url?: string
    mimeType?: string
    children?: DesktopFile[]
    component?: ComponentType<DesktopFileComponentProps>
    metadata?: Record<string, string>
}

export interface DesktopFileInput extends Omit<DesktopFile, "children" | "id" | "kind"> {
    id?: string
    kind?: DesktopFileKind
    children?: DesktopFileInput[]
}

export type DesktopFileSource =
    | DesktopFileInput[]
    | (() => DesktopFileInput[] | Promise<DesktopFileInput[]>)
    | {
          load: () => DesktopFileInput[] | Promise<DesktopFileInput[]>
      }

export type DesktopFileViewerMap = Partial<Record<DesktopFileKind, ComponentType<DesktopFileComponentProps>>>

export interface DesktopFileViewerDefinition {
    id?: string
    kind?: DesktopFileKind | DesktopFileKind[]
    extension?: string | string[]
    mimeType?: string | string[] | ((mimeType: string | undefined) => boolean)
    component: ComponentType<DesktopFileComponentProps>
}

export interface DesktopAppProps<TData = unknown> {
    windowId: string
    data?: TData
}

// `any` default is intentional: it allows heterogeneous arrays of apps that
// each declare their own `data` shape (TypeScript's bivariant treatment of `any`).
// Use `defineApp<TData>(...)` to opt in to a strongly-typed app declaration.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface DesktopApp<TData = any> {
    id: string
    name: string
    icon?: ReactNode
    component: ComponentType<DesktopAppProps<TData>>
    defaultSize?: DesktopSize
    minSize?: DesktopSize
    maxSize?: DesktopSize
    resizable?: boolean
    showOnDesktop?: boolean
    showInTaskbar?: boolean
    singleInstance?: boolean
}

/**
 * Helper for declaring an app with strongly-typed `data`. Returns the app
 * widened to `DesktopApp` so it can be combined with other apps in an array.
 */
export function defineApp<TData>(app: DesktopApp<TData>): DesktopApp {
    return app as DesktopApp
}

export interface DesktopPoint {
    x: number
    y: number
}

export interface DesktopSize {
    width: number
    height: number
}

export type DesktopWindowStatus = "open" | "minimized" | "closing"

export interface DesktopWindow {
    id: string
    appId: string
    title: string
    icon?: ReactNode
    data?: unknown
    zIndex: number
    status: DesktopWindowStatus
    position: DesktopPoint
    size: DesktopSize
    previousPosition?: DesktopPoint
    previousSize?: DesktopSize
    minSize: DesktopSize
    maxSize?: DesktopSize
    resizable: boolean
    isMaximized: boolean
}

export type DesktopContextMenuTarget =
    | {
          type: "desktop"
          point?: DesktopPoint
      }
    | {
          type: "file"
          file: DesktopFile
          selectedFiles?: DesktopFile[]
          folder?: DesktopFile
          point?: DesktopPoint
      }
    | {
          type: "folder"
          folder?: DesktopFile
          children: DesktopFile[]
          point?: DesktopPoint
      }
    | {
          type: "window"
          window: DesktopWindow
          point?: DesktopPoint
      }

export interface DesktopContextMenuApi {
    apps: DesktopApp[]
    files: DesktopFile[]
    windows: DesktopWindow[]
    focusedWindow?: DesktopWindow
    theme: "light" | "dark"
    wallpaper: DesktopWallpaper
    wifiEnabled: boolean
    setTheme: (theme: "light" | "dark") => void
    setWallpaper: (wallpaper: DesktopWallpaper) => void
    setWifiEnabled: (enabled: boolean) => void
    openWindow: (input: OpenWindowInput) => DesktopWindow | undefined
    openApp: (appId: string, data?: unknown) => DesktopWindow | undefined
    openFile: (fileId: string) => DesktopWindow | undefined
    closeWindow: (windowId: string) => void
    closeAllWindows: () => void
    minimizeWindow: (windowId: string) => void
    maximizeWindow: (windowId: string) => void
    snapWindow: (windowId: string, side: "left" | "right") => void
    setActiveWindowsPanelOpen: (open: boolean) => void
}

export type DesktopContextMenuFactory<TTarget extends DesktopContextMenuTarget = DesktopContextMenuTarget> = (
    target: TTarget,
    desktop: DesktopContextMenuApi
) => DesktopMenuItem[]

export interface DesktopContextMenus {
    desktop?: DesktopContextMenuFactory<Extract<DesktopContextMenuTarget, { type: "desktop" }>>
    file?: DesktopContextMenuFactory<Extract<DesktopContextMenuTarget, { type: "file" }>>
    folder?: DesktopContextMenuFactory<Extract<DesktopContextMenuTarget, { type: "folder" }>>
    window?: DesktopContextMenuFactory<Extract<DesktopContextMenuTarget, { type: "window" }>>
}

export interface DesktopSettings {
    title?: string
    storageKey?: string
    initialTheme?: "light" | "dark"
    wallpaper?: DesktopWallpaper
    openOnSingleClick?: boolean
    persistence?: boolean | DesktopPersistenceSettings
}

export interface DesktopPersistenceSettings {
    theme?: boolean
    wallpaper?: boolean
    windows?: boolean
}

export interface OpenWindowInput<TData = unknown> {
    appId: string
    title?: string
    data?: TData
    icon?: ReactNode
    size?: Partial<DesktopSize>
    position?: Partial<DesktopPoint>
}

export interface DesktopItem {
    id: string
    label: string
    icon?: ReactNode
    kind: "app" | "file"
    appId?: string
    fileId?: string
}
