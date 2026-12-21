export { DesktopProvider } from "./DesktopProvider"
export { useDesktop } from "./DesktopContext"
export { DesktopShell } from "./components/DesktopShell"
export { MobileShell } from "./components/MobileShell"
export { ResponsiveDesktopShell } from "./components/ResponsiveDesktopShell"
export {
    buildDesktopFileTree,
    defineDesktopApp,
    defineDesktopFile,
    markdownToDesktopFile,
    parseFrontmatter,
} from "./content"
export { FileExplorerApp } from "./apps/FileExplorerApp"
export { FileViewerApp } from "./apps/FileViewerApp"
export { defineApp } from "./types"
export { getFileSelectionRange, mergeFileSelection, toggleFileSelection, uniqueSelection } from "./fileSelection"
export { inferFileKind, listFiles, normalizeFileTree, searchFiles, sortFiles } from "./fileTree"
export { resolveFileViewer } from "./fileViewers"
export { desktopWallpapers, isDesktopWallpaper } from "./wallpapers"
export { windowCloseAnimationMs, windowReducer } from "./windowReducer"
export { createWindowId } from "./utils"
export { useFullscreen } from "./useFullscreen"
export { useMediaQuery } from "./useMediaQuery"
export type { ResponsiveDesktopShellProps } from "./components/ResponsiveDesktopShell"
export type { DesktopWallpaperOption } from "./wallpapers"
export type { DesktopProviderProps } from "./DesktopProvider"
export type { WindowAction, WorkspaceBounds } from "./windowReducer"
export type {
    DesktopMenu,
    DesktopMenuActionItem,
    DesktopMenuItem,
    DesktopMenuSeparatorItem,
    DesktopMenuSubmenuItem,
} from "./menuTypes"
export type {
    DesktopApp,
    DesktopAppProps,
    DesktopContextMenuApi,
    DesktopContextMenuFactory,
    DesktopContextMenus,
    DesktopContextMenuTarget,
    DesktopFile,
    DesktopFileComponentProps,
    DesktopFileInput,
    DesktopFileKind,
    DesktopFileSource,
    DesktopFileViewerMap,
    DesktopFileViewerDefinition,
    DesktopItem,
    DesktopPersistenceSettings,
    DesktopPoint,
    DesktopSettings,
    DesktopSize,
    DesktopWallpaper,
    DesktopWindow,
    DesktopWindowStatus,
    OpenWindowInput,
} from "./types"
export type { DesktopAppDefinition, DesktopContentRegistry, DesktopFileDefinition, DesktopIconInput } from "./content"
export type { DesktopContextValue } from "./DesktopContext"
