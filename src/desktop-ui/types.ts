import type { ComponentType, ReactElement } from "react"
import type { DesktopMenuItem } from "./menuTypes"

/** A glyph from the glyph registry, drawn in the active theme's icon treatment. */
export interface DesktopIconSpec {
    /** Glyph name, such as `"folder"` or `"timer"`. See `desktopGlyphs`. */
    glyph: string
    /** Item color. Treatments use it as the tile fill or gradient base. Any CSS color, including `var(--token)`. */
    color?: string
}

/**
 * An icon: a glyph name, a glyph with a color, or a React element. Glyphs follow the active theme's icon
 * treatment; elements are rendered as they are in every theme.
 */
export type DesktopIcon = string | DesktopIconSpec | ReactElement

export type DesktopIconTreatment = "outline-tile" | "pixel" | "glossy" | "flat-tile" | "phosphor"

export interface DesktopThemeLayout {
    /** Window title position. */
    titleAlign: "left" | "center"
    /** `"full-width"` attaches the dock to the bottom edge, like a taskbar. */
    dock: "floating" | "full-width"
    /** Animation intensity. `prefers-reduced-motion` always wins. */
    motion: "none" | "subtle" | "full"
}

/**
 * A theme changes how the desktop looks, never what it contains or how it behaves. Its tokens and slot
 * styles live in CSS scoped to `:root[data-desktop-theme="<id>"]`; this definition holds the data the
 * shell needs to offer and apply it.
 */
export interface DesktopThemeDefinition {
    id: string
    label: string
    description?: string
    /** Year shown on the theme timeline, such as `"1984"`. */
    era?: string
    /** Hidden themes are listed only while active; select them with `setTheme(id)`. */
    hidden?: boolean
    /** Supported color schemes. The first one is used when the preferred scheme is not supported. */
    colorSchemes: DesktopColorScheme[]
    /** Wallpapers offered while the theme is active. Defaults to the provider's `wallpapers`. */
    wallpapers?: DesktopWallpaperDefinition[]
    /** How glyph icons are drawn. */
    icons: DesktopIconTreatment
    layout?: Partial<DesktopThemeLayout>
}

export type DesktopFileKind = "folder" | "text" | "markdown" | "image" | "pdf" | "audio" | "video" | "url" | "component"
export type DesktopColorScheme = "light" | "dark"

/** Built-in wallpaper ids shipped with the library. */
export type BuiltInDesktopWallpaper =
    | "hills"
    | "aurora"
    | "grid"
    | "solid"
    | "sunset"
    | "midnight"
    | "misty-valley"
    | "winter-river"
    | "fjord-lake"
    | "mono-mountain"

/** A wallpaper id: one of the built-ins or any id registered through `DesktopProvider`'s `wallpapers` prop. */
// `string & {}` accepts any id while keeping editor autocompletion for the built-in ones.
export type DesktopWallpaper = BuiltInDesktopWallpaper | (string & {})

export interface DesktopWallpaperDefinition {
    id: DesktopWallpaper
    label: string
    description?: string
    /**
     * CSS `background` shorthand. It may use `--desktop-*` tokens. Pass an object to use a different
     * background per color scheme.
     */
    background: string | Record<DesktopColorScheme, string>
}

export interface DesktopFileComponentProps {
    file: DesktopFile
    windowId: string
}

export interface DesktopFile {
    id: string
    name: string
    kind: DesktopFileKind
    icon?: DesktopIcon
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
    icon?: DesktopIcon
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

/** Widget size in cells of the widget grid: small is 1×1, medium 2×1, and large 2×2. */
export type DesktopWidgetSize = "small" | "medium" | "large"

export interface DesktopWidgetProps {
    widgetId: string
}

/** A button in the widget's title bar, such as "Open" for the related app. */
export interface DesktopWidgetAction {
    label: string
    onSelect: (desktop: DesktopContextMenuApi) => void
}

/**
 * A small pinned panel, like a desk accessory: a title bar without window controls and a content area. The
 * desktop shows widgets in a column on the right, under the windows; the mobile launcher puts them at the top
 * of its first page, where one widget cell is two icon cells wide and two tall.
 */
export interface DesktopWidget {
    id: string
    title: string
    icon?: DesktopIcon
    /** Defaults to `"small"`. */
    size?: DesktopWidgetSize
    component: ComponentType<DesktopWidgetProps>
    action?: DesktopWidgetAction
    /** Show the widget on the mobile launcher. Defaults to `true`. */
    showOnMobile?: boolean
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
    icon?: DesktopIcon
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
    theme: string
    themes: DesktopThemeDefinition[]
    colorScheme: DesktopColorScheme
    colorSchemes: DesktopColorScheme[]
    wallpaper: DesktopWallpaper
    wallpapers: DesktopWallpaperDefinition[]
    wifiEnabled: boolean
    setTheme: (themeId: string) => void
    setColorScheme: (colorScheme: DesktopColorScheme) => void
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

/**
 * An entry in the mobile dock: an item id such as `"app:settings"` or `"file:data"`, or an object that
 * also overrides the label or icon shown in the dock.
 */
export type DesktopDockEntry = string | { id: string; label?: string; icon?: DesktopIcon }

/** How the content is presented: as a desktop with windows, or as a plain scrolling website. */
export type DesktopView = "desktop" | "website"

/** A website section: an item id such as `"app:about"` or `"file:links"`, or an object that also sets its title. */
export type DesktopWebsiteSection = string | { id: string; title?: string }

/**
 * The website view: the same content as a regular page, for visitors who prefer one. Apps render their
 * component, files render as in the file viewer, links become links, and folders list their contents.
 */
export interface DesktopWebsiteSettings {
    /** Sections in page order, each also listed in the header navigation. */
    sections: DesktopWebsiteSection[]
    /** A line under the site title at the top of the page. */
    tagline?: string
    /** Footer text. Defaults to the site title. */
    footer?: string
}

export interface DesktopSettings {
    title?: string
    storageKey?: string
    /** Color scheme on the first visit. Defaults to `"light"`. */
    initialColorScheme?: DesktopColorScheme
    /**
     * Theme id on the first visit. Defaults to the first registered theme. For compatibility, `"light"` and
     * `"dark"` set the initial color scheme instead when no theme has that id.
     */
    initialTheme?: string
    /** Wallpaper id on the first visit, used when the initial theme offers it. */
    wallpaper?: DesktopWallpaper
    /**
     * Let a `?theme=` URL parameter pick the theme, matched by id, label, or era (`?theme=1995`). Hidden
     * themes match too, so a link can share an easter egg. The parameter is applied once and then removed
     * from the address bar; the theme is saved like any other choice. Defaults to `false`.
     */
    allowThemeFromUrl?: boolean
    /**
     * Offer a website view of the content, with a "View as website" toggle in the menu bar, the Desktop menu,
     * and the mobile status bar. Off when not set.
     */
    website?: DesktopWebsiteSettings
    openOnSingleClick?: boolean
    persistence?: boolean | DesktopPersistenceSettings
    /**
     * Items pinned to the mobile dock, in order. Defaults to the first four apps shown in the taskbar.
     * Ids use the `app:<appId>` and `file:<fileId>` format.
     */
    mobileDock?: DesktopDockEntry[]
}

/** Settings after defaults are applied, as exposed by `useDesktop().settings`. */
type OptionalDesktopSettings = "mobileDock" | "initialTheme" | "wallpaper" | "website"

export type ResolvedDesktopSettings = Required<Omit<DesktopSettings, OptionalDesktopSettings>> &
    Pick<DesktopSettings, OptionalDesktopSettings>

export interface DesktopPersistenceSettings {
    theme?: boolean
    colorScheme?: boolean
    wallpaper?: boolean
    /** The desktop or website view. */
    view?: boolean
    windows?: boolean
}

export interface OpenWindowInput<TData = unknown> {
    appId: string
    title?: string
    data?: TData
    icon?: DesktopIcon
    size?: Partial<DesktopSize>
    position?: Partial<DesktopPoint>
}

export interface DesktopItem {
    id: string
    label: string
    icon?: DesktopIcon
    kind: "app" | "file"
    appId?: string
    fileId?: string
}
