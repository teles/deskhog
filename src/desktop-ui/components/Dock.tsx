import { useMemo, useState } from "react"
import { DesktopContextMenu } from "./DesktopContextMenu"
import { DesktopIconView } from "./DesktopIconView"
import { useDesktop } from "../DesktopContext"
import type { DesktopMenuItem } from "../menuTypes"
import type { DesktopApp, DesktopIcon, DesktopWindow } from "../types"

interface DockItem {
    app: DesktopApp
    icon: DesktopIcon | undefined
    windows: DesktopWindow[]
}

function getTopWindow(windows: DesktopWindow[]) {
    return [...windows].sort((left, right) => right.zIndex - left.zIndex)[0]
}

export function Dock() {
    const {
        apps,
        closeWindow,
        focusedWindow,
        minimizeWindow,
        openApp,
        restoreWindow,
        setActiveWindowsPanelOpen,
        windows,
        workspaceRef,
    } = useDesktop()
    const [contextMenu, setContextMenu] = useState<{
        x: number
        y: number
        items: DesktopMenuItem[]
    }>()
    const activeWindows = windows.filter((window) => window.status !== "closing")

    const items = useMemo<DockItem[]>(() => {
        return apps
            .filter((app) => app.showInTaskbar !== false || activeWindows.some((window) => window.appId === app.id))
            .map((app) => {
                const appWindows = activeWindows.filter((window) => window.appId === app.id)
                const topWindow = getTopWindow(appWindows)

                return {
                    app,
                    icon: app.showInTaskbar === false ? topWindow?.icon || app.icon : app.icon,
                    windows: appWindows,
                }
            })
    }, [activeWindows, apps])

    if (items.length === 0) return null

    const workspacePoint = (clientX: number, clientY: number) => {
        const bounds = workspaceRef.current?.getBoundingClientRect()
        return {
            x: clientX - (bounds?.left || 0),
            y: clientY - (bounds?.top || 0),
        }
    }

    const openDockMenu = (event: React.MouseEvent<HTMLButtonElement>, app: DesktopApp, appWindows: DesktopWindow[]) => {
        event.preventDefault()
        event.stopPropagation()

        const topWindow = getTopWindow(appWindows)
        const point = workspacePoint(event.clientX, event.clientY)
        const items: DesktopMenuItem[] = [
            {
                label: topWindow ? "New window" : "Open",
                icon: "plus",
                onSelect: () => {
                    openApp(app.id)
                    setContextMenu(undefined)
                },
            },
            {
                label: "Focus latest window",
                icon: "play",
                disabled: !topWindow,
                onSelect: () => {
                    if (topWindow) restoreWindow(topWindow.id)
                    setContextMenu(undefined)
                },
            },
            {
                label: "Minimize app windows",
                icon: "minimize",
                disabled: appWindows.length === 0,
                onSelect: () => {
                    appWindows.forEach((window) => minimizeWindow(window.id))
                    setContextMenu(undefined)
                },
            },
            {
                label: "Close app windows",
                icon: "close",
                disabled: appWindows.length === 0,
                variant: "danger",
                onSelect: () => {
                    appWindows.forEach((window) => closeWindow(window.id))
                    setContextMenu(undefined)
                },
            },
            { type: "separator" },
            {
                label: "Show active windows",
                icon: "windows",
                onSelect: () => {
                    setActiveWindowsPanelOpen(true)
                    setContextMenu(undefined)
                },
            },
        ]

        setContextMenu({ x: point.x, y: point.y, items })
    }

    return (
        <footer className="desktop-ui__dock-wrap" aria-label="Dock">
            <nav className="desktop-ui__dock" aria-label="Dock apps">
                {items.map(({ app, icon, windows: appWindows }) => {
                    const topWindow = getTopWindow(appWindows)
                    const isActive = focusedWindow?.appId === app.id
                    const isOpen = appWindows.length > 0

                    return (
                        <button
                            aria-label={
                                isOpen
                                    ? `${app.name}, ${appWindows.length} open ${appWindows.length === 1 ? "window" : "windows"}`
                                    : app.name
                            }
                            aria-pressed={isActive}
                            className={["desktop-ui__dock-item", isOpen ? "is-open" : "", isActive ? "is-active" : ""]
                                .filter(Boolean)
                                .join(" ")}
                            key={app.id}
                            onClick={() => {
                                setContextMenu(undefined)
                                if (topWindow) {
                                    restoreWindow(topWindow.id)
                                    return
                                }

                                openApp(app.id)
                            }}
                            onContextMenu={(event) => openDockMenu(event, app, appWindows)}
                            title={app.name}
                            type="button"
                        >
                            <span className="desktop-ui__dock-icon" aria-hidden="true">
                                <DesktopIconView icon={icon} fallback="app" size={36} variant="tile" />
                            </span>
                            {isOpen && <span className="desktop-ui__dock-dot" aria-hidden="true" />}
                            {appWindows.length > 1 && (
                                <span className="desktop-ui__dock-badge" aria-hidden="true">
                                    {appWindows.length}
                                </span>
                            )}
                        </button>
                    )
                })}
            </nav>
            {contextMenu && (
                <DesktopContextMenu
                    x={contextMenu.x}
                    y={contextMenu.y}
                    target={{ type: "desktop", point: { x: contextMenu.x, y: contextMenu.y } }}
                    items={contextMenu.items}
                    onClose={() => setContextMenu(undefined)}
                    portalToWorkspace
                />
            )}
        </footer>
    )
}
