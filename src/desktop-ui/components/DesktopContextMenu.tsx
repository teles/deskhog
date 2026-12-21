import {
    FcCancel,
    FcExpand,
    FcFile,
    FcLandscape,
    FcNightLandscape,
    FcOpenedFolder,
    FcSynchronize,
    FcViewDetails,
} from "react-icons/fc"
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { MenuItems } from "./MenuBar"
import { useDesktop } from "../DesktopContext"
import type { DesktopMenuItem } from "../menuTypes"
import type { DesktopContextMenuTarget, DesktopPoint } from "../types"
import { getOverflowOffset } from "../utils"

interface DesktopContextMenuProps {
    x: number
    y: number
    target: DesktopContextMenuTarget
    items?: DesktopMenuItem[]
    onClose: () => void
    onResetIcons?: () => void
    portalToWorkspace?: boolean
}

export function DesktopContextMenu({
    x,
    y,
    target,
    items: localItems = [],
    onClose,
    onResetIcons,
    portalToWorkspace = false,
}: DesktopContextMenuProps) {
    const desktop = useDesktop()
    const {
        closeAllWindows,
        closeWindow,
        contextMenus,
        focusWindow,
        maximizeWindow,
        minimizeWindow,
        openApp,
        openFile,
        setActiveWindowsPanelOpen,
        setColorScheme,
        setWallpaper,
        colorScheme,
        wallpaper,
        wallpapers,
        windows,
        workspaceRef,
    } = desktop
    const ref = useRef<HTMLDivElement>(null)
    const [offset, setOffset] = useState<DesktopPoint>({ x: 0, y: 0 })
    const activeWindows = windows.filter((window) => window.status !== "closing")

    // Pull the menu back inside the viewport before paint when it would overflow an edge.
    useLayoutEffect(() => {
        const menu = ref.current
        if (!menu) return

        // Measure from the requested point rather than the rendered one, which may still carry an
        // offset applied for a previous point. This keeps the effect idempotent (StrictMode runs it twice).
        const rect = menu.getBoundingClientRect()
        const origin = { x: rect.left - menu.offsetLeft, y: rect.top - menu.offsetTop }
        setOffset(
            getOverflowOffset(
                { x: origin.x + x, y: origin.y + y, width: rect.width, height: rect.height },
                { width: window.innerWidth, height: window.innerHeight }
            )
        )
    }, [x, y])

    useEffect(() => {
        const onPointerDown = (event: PointerEvent) => {
            if (!ref.current?.contains(event.target as Node)) onClose()
        }
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose()
        }

        window.addEventListener("pointerdown", onPointerDown)
        window.addEventListener("keydown", onKeyDown)
        return () => {
            window.removeEventListener("pointerdown", onPointerDown)
            window.removeEventListener("keydown", onKeyDown)
        }
    }, [onClose])

    const items = useMemo<DesktopMenuItem[]>(() => {
        const selectedFiles =
            target.type === "file" && target.selectedFiles?.length
                ? target.selectedFiles
                : target.type === "file"
                  ? [target.file]
                  : []
        const targetItems: DesktopMenuItem[] =
            target.type === "file"
                ? [
                      {
                          label:
                              selectedFiles.length > 1
                                  ? `Open ${selectedFiles.length} items`
                                  : target.file.kind === "folder"
                                    ? "Open folder"
                                    : "Open file",
                          icon: target.file.icon || <FcFile size={14} />,
                          onSelect: () => {
                              selectedFiles.forEach((file) => openFile(file.id))
                              onClose()
                          },
                      },
                      { type: "separator" },
                  ]
                : target.type === "folder" && target.folder
                  ? [
                        {
                            label: "Open folder",
                            icon: target.folder.icon || <FcOpenedFolder size={14} />,
                            onSelect: () => {
                                openFile(target.folder?.id || "")
                                onClose()
                            },
                        },
                        { type: "separator" },
                    ]
                  : target.type === "window"
                    ? [
                          {
                              label: "Focus window",
                              icon: target.window.icon,
                              onSelect: () => {
                                  focusWindow(target.window.id)
                                  onClose()
                              },
                          },
                          {
                              label: "Minimize",
                              onSelect: () => {
                                  minimizeWindow(target.window.id)
                                  onClose()
                              },
                          },
                          {
                              label: target.window.isMaximized ? "Restore" : "Maximize",
                              icon: <FcExpand size={14} />,
                              onSelect: () => {
                                  maximizeWindow(target.window.id)
                                  onClose()
                              },
                          },
                          {
                              label: "Close",
                              icon: <FcCancel size={14} />,
                              variant: "danger",
                              onSelect: () => {
                                  closeWindow(target.window.id)
                                  onClose()
                              },
                          },
                          { type: "separator" },
                      ]
                    : []

        const builtInItems: DesktopMenuItem[] = [
            ...targetItems,
            {
                label: "Open files",
                icon: <FcOpenedFolder size={14} />,
                onSelect: () => {
                    openApp("file-explorer")
                    onClose()
                },
            },
            {
                label: "Active windows",
                icon: <FcViewDetails size={14} />,
                disabled: activeWindows.length === 0,
                onSelect: () => {
                    setActiveWindowsPanelOpen(true)
                    onClose()
                },
            },
            { type: "separator" },
            {
                type: "submenu",
                label: "Theme",
                icon: colorScheme === "light" ? <FcLandscape size={14} /> : <FcNightLandscape size={14} />,
                items: [
                    {
                        label: "Light",
                        icon: <FcLandscape size={14} />,
                        onSelect: () => {
                            setColorScheme("light")
                            onClose()
                        },
                    },
                    {
                        label: "Dark",
                        icon: <FcNightLandscape size={14} />,
                        onSelect: () => {
                            setColorScheme("dark")
                            onClose()
                        },
                    },
                ],
            },
            {
                type: "submenu",
                label: "Wallpaper",
                icon: <FcViewDetails size={14} />,
                items: wallpapers.map((candidate) => ({
                    label: candidate.label,
                    icon: wallpaper === candidate.id ? <FcViewDetails size={14} /> : undefined,
                    onSelect: () => {
                        setWallpaper(candidate.id)
                        onClose()
                    },
                })),
            },
            ...(onResetIcons
                ? [
                      {
                          label: "Reset icon positions",
                          icon: <FcSynchronize size={14} />,
                          onSelect: () => {
                              onResetIcons()
                              onClose()
                          },
                      },
                  ]
                : []),
            { type: "separator" },
            {
                label: "Close all windows",
                icon: <FcCancel size={14} />,
                disabled: activeWindows.length === 0,
                onSelect: () => {
                    closeAllWindows()
                    onClose()
                },
            },
        ]

        const extensionItems =
            target.type === "desktop"
                ? contextMenus.desktop?.(target, desktop)
                : target.type === "file"
                  ? contextMenus.file?.(target, desktop)
                  : target.type === "folder"
                    ? contextMenus.folder?.(target, desktop)
                    : contextMenus.window?.(target, desktop)

        return [
            ...localItems,
            ...(localItems.length > 0 ? [{ type: "separator" as const }] : []),
            ...(extensionItems || []),
            ...(extensionItems?.length ? [{ type: "separator" as const }] : []),
            ...builtInItems,
        ]
    }, [
        closeAllWindows,
        closeWindow,
        contextMenus,
        desktop,
        focusWindow,
        localItems,
        maximizeWindow,
        minimizeWindow,
        onClose,
        onResetIcons,
        openApp,
        openFile,
        setActiveWindowsPanelOpen,
        setColorScheme,
        setWallpaper,
        target,
        colorScheme,
        wallpaper,
        wallpapers,
        activeWindows.length,
    ])

    const menu = (
        <div
            className="desktop-ui__context-menu"
            ref={ref}
            style={{ left: x - offset.x, top: y - offset.y }}
            onContextMenu={(event) => event.preventDefault()}
        >
            <MenuItems items={items} onClose={onClose} ariaLabel="Desktop context menu" />
        </div>
    )

    if (portalToWorkspace && workspaceRef.current) {
        return createPortal(menu, workspaceRef.current)
    }

    return menu
}
