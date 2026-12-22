import { isValidElement, type ComponentType } from "react"
import {
    LuAppWindow,
    LuBookOpen,
    LuBox,
    LuCamera,
    LuChartColumn,
    LuCheck,
    LuChevronDown,
    LuChevronLeft,
    LuChevronRight,
    LuChevronUp,
    LuCode,
    LuCopy,
    LuDatabase,
    LuExternalLink,
    LuFile,
    LuFileText,
    LuFolder,
    LuFolderOpen,
    LuGamepad2,
    LuGlobe,
    LuImage,
    LuInfo,
    LuLayers,
    LuLayoutGrid,
    LuLightbulb,
    LuLink,
    LuList,
    LuMaximize2,
    LuMenu,
    LuMinimize2,
    LuMinus,
    LuMonitor,
    LuMoon,
    LuMoveDiagonal2,
    LuMusic,
    LuNotebookPen,
    LuPalette,
    LuPencil,
    LuPlay,
    LuPlus,
    LuPuzzle,
    LuRefreshCw,
    LuSearch,
    LuSettings,
    LuShieldCheck,
    LuSmile,
    LuSparkles,
    LuSquare,
    LuSun,
    LuTable,
    LuTerminal,
    LuTimer,
    LuTriangleAlert,
    LuUser,
    LuVideo,
    LuWifi,
    LuWifiOff,
    LuX,
} from "react-icons/lu"
import type { DesktopFile, DesktopFileKind, DesktopIcon, DesktopIconSpec } from "./types"

export type DesktopGlyphComponent = ComponentType<{ size?: number | string; "aria-hidden"?: boolean }>
export type DesktopGlyphSet = Record<string, DesktopGlyphComponent>

/**
 * Built-in glyphs (Lucide). Pass `glyphs` to `DesktopProvider` to add names or replace any of them, for
 * example with a pixel icon set.
 */
export const desktopGlyphs: DesktopGlyphSet = {
    // Shell
    alert: LuTriangleAlert,
    check: LuCheck,
    "chevron-down": LuChevronDown,
    "chevron-left": LuChevronLeft,
    "chevron-right": LuChevronRight,
    "chevron-up": LuChevronUp,
    close: LuX,
    external: LuExternalLink,
    fullscreen: LuMaximize2,
    "fullscreen-exit": LuMinimize2,
    maximize: LuSquare,
    menu: LuMenu,
    minimize: LuMinus,
    moon: LuMoon,
    play: LuPlay,
    plus: LuPlus,
    refresh: LuRefreshCw,
    resize: LuMoveDiagonal2,
    restore: LuCopy,
    search: LuSearch,
    sun: LuSun,
    wifi: LuWifi,
    "wifi-off": LuWifiOff,
    windows: LuList,

    // Items
    app: LuAppWindow,
    audio: LuMusic,
    book: LuBookOpen,
    box: LuBox,
    camera: LuCamera,
    chart: LuChartColumn,
    code: LuCode,
    data: LuDatabase,
    edit: LuPencil,
    file: LuFile,
    folder: LuFolder,
    "folder-open": LuFolderOpen,
    game: LuGamepad2,
    globe: LuGlobe,
    grid: LuLayoutGrid,
    idea: LuLightbulb,
    image: LuImage,
    info: LuInfo,
    layers: LuLayers,
    link: LuLink,
    monitor: LuMonitor,
    notes: LuNotebookPen,
    palette: LuPalette,
    puzzle: LuPuzzle,
    settings: LuSettings,
    shield: LuShieldCheck,
    smile: LuSmile,
    sparkles: LuSparkles,
    table: LuTable,
    terminal: LuTerminal,
    text: LuFileText,
    timer: LuTimer,
    user: LuUser,
    video: LuVideo,
}

/** Identity helper that types a glyph set. */
export function defineDesktopGlyphs(glyphs: DesktopGlyphSet): DesktopGlyphSet {
    return glyphs
}

/** Normalizes a glyph name or spec; returns undefined for React elements and empty values. */
export function toDesktopIconSpec(icon: DesktopIcon | null | undefined): DesktopIconSpec | undefined {
    if (icon == null || icon === "") return undefined
    if (typeof icon === "string") return { glyph: icon }
    if (isValidElement(icon) || typeof icon !== "object") return undefined
    return "glyph" in icon && typeof icon.glyph === "string" ? icon : undefined
}

const fileKindIcons: Record<DesktopFileKind, DesktopIconSpec> = {
    folder: { glyph: "folder", color: "var(--desktop-icon-folder)" },
    text: { glyph: "text", color: "var(--desktop-icon-document)" },
    markdown: { glyph: "text", color: "var(--desktop-icon-document)" },
    pdf: { glyph: "text", color: "var(--desktop-icon-document)" },
    image: { glyph: "image", color: "var(--desktop-icon-media)" },
    audio: { glyph: "audio", color: "var(--desktop-icon-media)" },
    video: { glyph: "video", color: "var(--desktop-icon-media)" },
    url: { glyph: "globe", color: "var(--desktop-icon-link)" },
    component: { glyph: "app", color: "var(--desktop-icon-app)" },
}

/** The file's own icon, or the default icon for its kind. */
export function getFileIcon(file: Pick<DesktopFile, "icon" | "kind">): DesktopIcon {
    return file.icon || fileKindIcons[file.kind] || fileKindIcons.text
}
