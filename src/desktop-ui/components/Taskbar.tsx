import {
    FcCancel,
    FcCheckmark,
    FcCollapse,
    FcExpand,
    FcLandscape,
    FcNext,
    FcNightLandscape,
    FcOpenedFolder,
    FcPrevious,
    FcViewDetails,
} from "react-icons/fc"
import { LuMaximize2, LuMinimize2, LuWifi, LuWifiOff } from "react-icons/lu"
import { MenuBar } from "./MenuBar"
import { useDesktop } from "../DesktopContext"
import type { DesktopMenu, DesktopMenuItem } from "../menuTypes"
import type { DesktopFile } from "../types"
import { useFullscreen } from "../useFullscreen"

function Clock() {
    const time = new Intl.DateTimeFormat(undefined, {
        hour: "2-digit",
        minute: "2-digit",
    }).format(new Date())

    return <span className="desktop-ui__clock min-w-[50px] text-desk-muted text-[12.5px] text-right">{time}</span>
}

export function Taskbar() {
    const {
        apps,
        closeAllWindows,
        closeWindow,
        files,
        focusedWindow,
        maximizeWindow,
        minimizeWindow,
        openApp,
        openFile,
        settings,
        setActiveWindowsPanelOpen,
        setColorScheme,
        setWallpaper,
        snapWindow,
        colorScheme,
        wallpaper,
        wallpapers,
        wifiEnabled,
        setWifiEnabled,
        windows,
    } = useDesktop()
    const { isFullscreen, isFullscreenSupported, toggleFullscreen } = useFullscreen()

    const visibleApps = apps.filter((app) => app.showInTaskbar !== false)
    const activeWindows = windows.filter((window) => window.status !== "closing")
    const appMenuItems: DesktopMenuItem[] = visibleApps.map((app) => ({
        label: app.name,
        icon: app.icon,
        onSelect: () => openApp(app.id),
    }))
    const fileMenuItems = files.map((file) => fileToMenuItem(file, openFile))

    const menus: DesktopMenu[] = [
        {
            label: "Desktop",
            items: [
                {
                    label: "Open files",
                    icon: <FcOpenedFolder size={14} />,
                    onSelect: () => openApp("file-explorer"),
                },
                {
                    label: "Active windows",
                    icon: <FcViewDetails size={14} />,
                    disabled: activeWindows.length === 0,
                    onSelect: () => setActiveWindowsPanelOpen(true),
                },
                { type: "separator" },
                {
                    type: "submenu",
                    label: "Theme",
                    icon: colorScheme === "light" ? <FcLandscape size={14} /> : <FcNightLandscape size={14} />,
                    items: [
                        {
                            label: "Light",
                            icon: colorScheme === "light" ? <FcCheckmark size={14} /> : undefined,
                            onSelect: () => setColorScheme("light"),
                        },
                        {
                            label: "Dark",
                            icon: colorScheme === "dark" ? <FcCheckmark size={14} /> : undefined,
                            onSelect: () => setColorScheme("dark"),
                        },
                    ],
                },
                {
                    type: "submenu",
                    label: "Wallpaper",
                    icon: <FcViewDetails size={14} />,
                    items: wallpapers.map((candidate) => ({
                        label: candidate.label,
                        icon: wallpaper === candidate.id ? <FcCheckmark size={14} /> : undefined,
                        onSelect: () => setWallpaper(candidate.id),
                    })),
                },
                {
                    label: wifiEnabled ? "Turn Wi-Fi off" : "Turn Wi-Fi on",
                    icon: wifiEnabled ? <LuWifi size={14} /> : <LuWifiOff size={14} />,
                    onSelect: () => setWifiEnabled(!wifiEnabled),
                },
                ...(isFullscreenSupported
                    ? [
                          {
                              label: isFullscreen ? "Exit fullscreen" : "Enter fullscreen",
                              icon: isFullscreen ? <LuMinimize2 size={14} /> : <LuMaximize2 size={14} />,
                              onSelect: toggleFullscreen,
                          },
                      ]
                    : []),
                { type: "separator" },
                {
                    label: "Close all windows",
                    icon: <FcCancel size={14} />,
                    disabled: activeWindows.length === 0,
                    onSelect: closeAllWindows,
                },
            ],
        },
        {
            label: "Apps",
            items: appMenuItems.length > 0 ? appMenuItems : [{ label: "No apps", disabled: true }],
        },
        {
            label: "Files",
            items: fileMenuItems.length > 0 ? fileMenuItems : [{ label: "No files", disabled: true }],
        },
        {
            label: "Window",
            items: [
                {
                    label: "Minimize",
                    icon: <FcCollapse size={14} />,
                    disabled: !focusedWindow,
                    onSelect: () => focusedWindow && minimizeWindow(focusedWindow.id),
                },
                {
                    label: focusedWindow?.isMaximized ? "Restore" : "Maximize",
                    icon: <FcExpand size={14} />,
                    disabled: !focusedWindow,
                    onSelect: () => focusedWindow && maximizeWindow(focusedWindow.id),
                },
                {
                    type: "submenu",
                    label: "Snap",
                    disabled: !focusedWindow,
                    items: [
                        {
                            label: "Left half",
                            icon: <FcPrevious size={14} />,
                            onSelect: () => focusedWindow && snapWindow(focusedWindow.id, "left"),
                        },
                        {
                            label: "Right half",
                            icon: <FcNext size={14} />,
                            onSelect: () => focusedWindow && snapWindow(focusedWindow.id, "right"),
                        },
                    ],
                },
                { type: "separator" },
                {
                    label: "Close window",
                    disabled: !focusedWindow,
                    onSelect: () => focusedWindow && closeWindow(focusedWindow.id),
                },
            ],
        },
    ]

    return (
        <header className="desktop-ui__taskbar relative z-[1000] min-h-[34px] grid gap-2 items-center px-1.5 py-0.5 border-b border-desk-border bg-desk-bg-soft backdrop-blur-[18px]">
            <div className="desktop-ui__taskbar-left flex items-center gap-1.5 min-w-0">
                <button className="desktop-ui__brand" type="button" onClick={() => openApp("file-explorer")}>
                    <span className="desktop-ui__brand-mark" />
                    {settings.title}
                </button>
                <MenuBar menus={menus} />
            </div>

            <div className="desktop-ui__taskbar-right flex items-center gap-1.5 min-w-0">
                <button
                    className="desktop-ui__icon-button"
                    type="button"
                    aria-label="Toggle theme"
                    onClick={() => setColorScheme(colorScheme === "light" ? "dark" : "light")}
                >
                    {colorScheme === "light" ? <FcNightLandscape size={16} /> : <FcLandscape size={16} />}
                </button>
                <button
                    className="desktop-ui__icon-button desktop-ui__windows-count"
                    type="button"
                    aria-label="Open active windows panel"
                    onClick={() => setActiveWindowsPanelOpen(true)}
                >
                    <FcViewDetails size={16} />
                    <span>{activeWindows.length}</span>
                </button>
                <button
                    className={["desktop-ui__icon-button", "desktop-ui__wifi-button", wifiEnabled ? "" : "is-offline"]
                        .filter(Boolean)
                        .join(" ")}
                    type="button"
                    aria-label={wifiEnabled ? "Wi-Fi on. Turn Wi-Fi off" : "Wi-Fi off. Turn Wi-Fi on"}
                    title={wifiEnabled ? "Wi-Fi on" : "Wi-Fi off"}
                    aria-pressed={wifiEnabled}
                    onClick={() => setWifiEnabled(!wifiEnabled)}
                >
                    {wifiEnabled ? <LuWifi size={16} /> : <LuWifiOff size={16} />}
                </button>
                {isFullscreenSupported && (
                    <button
                        className="desktop-ui__icon-button desktop-ui__fullscreen-button"
                        type="button"
                        aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                        title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                        aria-pressed={isFullscreen}
                        onClick={toggleFullscreen}
                    >
                        {isFullscreen ? <LuMinimize2 size={16} /> : <LuMaximize2 size={16} />}
                    </button>
                )}
                <Clock />
            </div>
        </header>
    )
}

function fileToMenuItem(file: DesktopFile, openFile: (fileId: string) => unknown): DesktopMenuItem {
    if (file.kind === "folder") {
        return {
            type: "submenu",
            label: file.name,
            icon: file.icon || <FcOpenedFolder size={14} />,
            items: [
                {
                    label: "Open folder",
                    icon: file.icon || <FcOpenedFolder size={14} />,
                    onSelect: () => openFile(file.id),
                },
                ...(file.children && file.children.length > 0 ? [{ type: "separator" as const }] : []),
                ...(file.children || []).map((child) => fileToMenuItem(child, openFile)),
            ],
        }
    }

    return {
        label: file.name,
        icon: file.icon,
        onSelect: () => openFile(file.id),
    }
}
