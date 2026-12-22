import { getAppearanceMenuItems } from "../appearanceMenu"
import { DesktopIconView } from "./DesktopIconView"
import { MenuBar } from "./MenuBar"
import { useDesktop } from "../DesktopContext"
import type { DesktopMenu, DesktopMenuItem } from "../menuTypes"
import type { DesktopFile } from "../types"
import { useFullscreen } from "../useFullscreen"
import { hasWebsiteView } from "../view"

function Clock() {
    const time = new Intl.DateTimeFormat(undefined, {
        hour: "2-digit",
        minute: "2-digit",
    }).format(new Date())

    return <span className="desktop-ui__clock min-w-[50px] text-right">{time}</span>
}

export function Taskbar() {
    const desktop = useDesktop()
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
        setView,
        snapWindow,
        colorScheme,
        colorSchemes,
        wifiEnabled,
        setWifiEnabled,
        windows,
    } = desktop
    const { isFullscreen, isFullscreenSupported, toggleFullscreen } = useFullscreen()
    const websiteAvailable = hasWebsiteView(settings)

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
                    icon: "folder-open",
                    onSelect: () => openApp("file-explorer"),
                },
                {
                    label: "Active windows",
                    icon: "windows",
                    disabled: activeWindows.length === 0,
                    onSelect: () => setActiveWindowsPanelOpen(true),
                },
                { type: "separator" },
                ...getAppearanceMenuItems(desktop),
                ...(websiteAvailable
                    ? [{ label: "View as website", icon: "globe", onSelect: () => setView("website") }]
                    : []),
                {
                    label: wifiEnabled ? "Turn Wi-Fi off" : "Turn Wi-Fi on",
                    icon: wifiEnabled ? "wifi" : "wifi-off",
                    onSelect: () => setWifiEnabled(!wifiEnabled),
                },
                ...(isFullscreenSupported
                    ? [
                          {
                              label: isFullscreen ? "Exit fullscreen" : "Enter fullscreen",
                              icon: isFullscreen ? "fullscreen-exit" : "fullscreen",
                              onSelect: toggleFullscreen,
                          },
                      ]
                    : []),
                { type: "separator" },
                {
                    label: "Close all windows",
                    icon: "close",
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
                    icon: "minimize",
                    disabled: !focusedWindow,
                    onSelect: () => focusedWindow && minimizeWindow(focusedWindow.id),
                },
                {
                    label: focusedWindow?.isMaximized ? "Restore" : "Maximize",
                    icon: focusedWindow?.isMaximized ? "restore" : "maximize",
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
                            icon: "chevron-left",
                            onSelect: () => focusedWindow && snapWindow(focusedWindow.id, "left"),
                        },
                        {
                            label: "Right half",
                            icon: "chevron-right",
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
        <header className="desktop-ui__taskbar relative z-[1000] grid gap-2 items-center px-1.5 py-0.5">
            <div className="desktop-ui__taskbar-left flex items-center gap-1.5 min-w-0">
                <button className="desktop-ui__brand" type="button" onClick={() => openApp("file-explorer")}>
                    <span className="desktop-ui__brand-mark" />
                    {settings.title}
                </button>
                <MenuBar menus={menus} />
            </div>

            <div className="desktop-ui__taskbar-right flex items-center gap-1.5 min-w-0">
                {websiteAvailable && (
                    <button
                        className="desktop-ui__button desktop-ui__website-toggle"
                        type="button"
                        title="View as website"
                        onClick={() => setView("website")}
                    >
                        <DesktopIconView icon="globe" size={15} variant="inline" />
                        Website
                    </button>
                )}
                {colorSchemes.length > 1 && (
                    <button
                        className="desktop-ui__icon-button"
                        type="button"
                        aria-label={colorScheme === "light" ? "Switch to dark mode" : "Switch to light mode"}
                        onClick={() => setColorScheme(colorScheme === "light" ? "dark" : "light")}
                    >
                        <DesktopIconView icon={colorScheme === "light" ? "moon" : "sun"} size={16} />
                    </button>
                )}
                <button
                    className="desktop-ui__icon-button desktop-ui__windows-count"
                    type="button"
                    aria-label="Open active windows panel"
                    onClick={() => setActiveWindowsPanelOpen(true)}
                >
                    <DesktopIconView icon="windows" size={16} />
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
                    <DesktopIconView icon={wifiEnabled ? "wifi" : "wifi-off"} size={16} />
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
                        <DesktopIconView icon={isFullscreen ? "fullscreen-exit" : "fullscreen"} size={16} />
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
            icon: file.icon || "folder",
            items: [
                {
                    label: "Open folder",
                    icon: file.icon || "folder",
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
