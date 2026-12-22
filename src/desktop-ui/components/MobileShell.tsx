import { useEffect, useMemo, useState, type UIEvent } from "react"
import { LuBatteryFull, LuSignalHigh, LuWifi, LuWifiOff } from "react-icons/lu"
import { useDesktop } from "../DesktopContext"
import { getDesktopItems, getDockItems } from "../desktopItems"
import { paginateMobileLauncher } from "../mobileLauncher"
import { hasWebsiteView } from "../view"
import type { DesktopApp, DesktopDockEntry, DesktopFile, DesktopItem, DesktopWidget, DesktopWindow } from "../types"
import { useFullscreen } from "../useFullscreen"
import { useWallpaperStyle } from "../useWallpaperStyle"
import { DesktopIconView } from "./DesktopIconView"
import { DesktopWebsite } from "./DesktopWebsite"
import { DesktopWidgetFrame } from "./DesktopWidgetFrame"

function activeWindows(windows: DesktopWindow[]) {
    return windows.filter((window) => window.status !== "closing")
}

function getWindowStatusLabel(window: DesktopWindow) {
    return window.status === "minimized" ? "minimized" : "open"
}

function getLatestAppWindow(windows: DesktopWindow[], appId: string) {
    return windows.filter((window) => window.appId === appId).sort((left, right) => right.zIndex - left.zIndex)[0]
}

type MobileLauncherItem = DesktopItem & {
    fileKind?: DesktopFile["kind"]
}

function sortMobileItems(items: MobileLauncherItem[]) {
    return [...items].sort((left, right) =>
        left.label.localeCompare(right.label, undefined, { numeric: true, sensitivity: "base" })
    )
}

function isWindowDataRecord(data: unknown): data is Record<string, unknown> {
    return Boolean(data) && typeof data === "object"
}

function windowMatchesItem(window: DesktopWindow | undefined, item: DesktopItem) {
    if (!window) return false
    if (item.kind === "app") return window.appId === item.appId

    if (!item.fileId || !isWindowDataRecord(window.data)) return false
    return window.data.fileId === item.fileId || window.data.folderId === item.fileId
}

function countItemWindows(windows: DesktopWindow[], item: DesktopItem) {
    let count = 0
    for (const window of windows) {
        if (window.status === "closing") continue
        if (item.kind === "app" && window.appId === item.appId) {
            count += 1
            continue
        }
        if (item.kind === "file" && item.fileId && isWindowDataRecord(window.data)) {
            if (window.data.fileId === item.fileId || window.data.folderId === item.fileId) count += 1
        }
    }
    return count
}

function formatClockTime(date: Date) {
    return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
}

function useClockTime() {
    const [now, setNow] = useState(() => new Date())

    useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date()), 30_000)
        return () => window.clearInterval(timer)
    }, [])

    return formatClockTime(now)
}

interface BatterySnapshot {
    level: number
    charging: boolean
    supported: boolean
}

interface BatteryManagerLike extends EventTarget {
    level: number
    charging: boolean
}

function useBatteryStatus(): BatterySnapshot {
    const [snapshot, setSnapshot] = useState<BatterySnapshot>({ level: 1, charging: false, supported: false })

    useEffect(() => {
        const nav =
            typeof navigator !== "undefined"
                ? (navigator as Navigator & { getBattery?: () => Promise<BatteryManagerLike> })
                : undefined
        if (!nav?.getBattery) return

        let battery: BatteryManagerLike | undefined
        let cancelled = false

        const update = () => {
            if (!battery || cancelled) return
            setSnapshot({ level: battery.level, charging: battery.charging, supported: true })
        }

        nav.getBattery()
            .then((result) => {
                if (cancelled) return
                battery = result
                update()
                battery.addEventListener("levelchange", update)
                battery.addEventListener("chargingchange", update)
            })
            .catch(() => undefined)

        return () => {
            cancelled = true
            if (battery) {
                battery.removeEventListener("levelchange", update)
                battery.removeEventListener("chargingchange", update)
            }
        }
    }, [])

    return snapshot
}

function MobileStatusIndicators() {
    const { wifiEnabled } = useDesktop()
    const battery = useBatteryStatus()
    const percent = Math.round(battery.level * 100)

    return (
        <div className="desktop-ui__mobile-status-indicators" aria-hidden="true">
            <LuSignalHigh size={15} />
            {wifiEnabled ? <LuWifi size={15} /> : <LuWifiOff size={15} />}
            <span className="desktop-ui__mobile-status-battery">
                {battery.supported && <small>{percent}%</small>}
                <LuBatteryFull size={18} />
            </span>
        </div>
    )
}

interface MobileStatusBarProps {
    rightSlot?: React.ReactNode
    variant?: "launcher" | "window"
}

function MobileStatusBar({ rightSlot, variant = "launcher" }: MobileStatusBarProps) {
    const clockTime = useClockTime()

    return (
        <div
            className={`desktop-ui__mobile-status-bar desktop-ui__mobile-status-bar--${variant}`}
            aria-label="Mobile status"
        >
            <time dateTime={new Date().toISOString()}>{clockTime}</time>
            <div className="desktop-ui__mobile-status-right">
                {rightSlot}
                <MobileStatusIndicators />
            </div>
        </div>
    )
}

interface MobileHomeIndicatorProps {
    onActivate?: () => void
    label?: string
}

function MobileHomeIndicator({ onActivate, label = "Go to home" }: MobileHomeIndicatorProps) {
    if (onActivate) {
        return (
            <button
                type="button"
                className="desktop-ui__mobile-home-indicator is-interactive"
                aria-label={label}
                onClick={onActivate}
            >
                <span aria-hidden="true" />
            </button>
        )
    }

    return (
        <div className="desktop-ui__mobile-home-indicator" aria-hidden="true">
            <span />
        </div>
    )
}

export function MobileShell() {
    const {
        apps,
        closeAllWindows,
        closeWindow,
        files,
        focusedWindow,
        openApp,
        openFile,
        restoreWindow,
        setActiveWindowsPanelOpen,
        settings,
        setView,
        view,
        wallpaper,
        widgets,
        windows,
        workspaceRef,
    } = useDesktop()
    const wallpaperStyle = useWallpaperStyle()
    const items = useMemo(() => getDesktopItems(apps, files), [apps, files])
    const openWindows = activeWindows(windows)

    const openOrRestoreApp = (appId: string) => {
        const latestWindow = getLatestAppWindow(openWindows, appId)
        if (latestWindow) {
            restoreWindow(latestWindow.id)
            return
        }

        openApp(appId)
    }

    const openItem = (item: DesktopItem) => {
        if (item.kind === "app" && item.appId) {
            openOrRestoreApp(item.appId)
            return
        }

        if (item.kind === "file" && item.fileId) openFile(item.fileId)
    }

    if (view === "website") return <DesktopWebsite />

    return (
        <div
            className={`desktop-ui desktop-ui--mobile desktop-ui--wallpaper-${wallpaper} fixed inset-0 flex flex-col overscroll-none [-webkit-tap-highlight-color:transparent] text-desk-text select-none`}
            style={wallpaperStyle}
        >
            <main className="desktop-ui__mobile-workspace" ref={workspaceRef}>
                {focusedWindow ? (
                    <MobileWindowFrame window={focusedWindow} />
                ) : (
                    <MobileLauncher
                        apps={apps}
                        dockEntries={settings.mobileDock}
                        files={files}
                        focusedWindow={focusedWindow}
                        items={items}
                        openWindows={openWindows}
                        title={settings.title}
                        widgets={widgets}
                        onOpenItem={openItem}
                        onOpenWindows={() => setActiveWindowsPanelOpen(true)}
                        onViewWebsite={hasWebsiteView(settings) ? () => setView("website") : undefined}
                    />
                )}

                <MobileTaskSwitcher
                    windows={openWindows}
                    onCloseAll={closeAllWindows}
                    onCloseWindow={closeWindow}
                    onRestoreWindow={restoreWindow}
                />
            </main>
        </div>
    )
}

interface MobileLauncherProps {
    apps: DesktopApp[]
    dockEntries?: DesktopDockEntry[]
    focusedWindow?: DesktopWindow
    files: DesktopFile[]
    items: DesktopItem[]
    openWindows: DesktopWindow[]
    title: string
    widgets: DesktopWidget[]
    onOpenItem: (item: DesktopItem) => void
    onOpenWindows: () => void
    /** Switches to the website view; the button is shown only when set. */
    onViewWebsite?: () => void
}

function MobileLauncher({
    apps,
    dockEntries,
    focusedWindow,
    files,
    items,
    onOpenItem,
    onOpenWindows,
    openWindows,
    title,
    widgets,
    onViewWebsite,
}: MobileLauncherProps) {
    const [activePageIndex, setActivePageIndex] = useState(0)
    const [searchQuery, setSearchQuery] = useState("")
    const dockItems = useMemo(() => getDockItems(dockEntries, apps, files), [apps, dockEntries, files])
    const dockItemIds = useMemo(() => new Set(dockItems.map((item) => item.id)), [dockItems])
    const launcherItems = useMemo(
        () => sortMobileItems(items.filter((item) => !dockItemIds.has(item.id)) as MobileLauncherItem[]),
        [dockItemIds, items]
    )
    const trimmedSearch = searchQuery.trim().toLowerCase()
    const filteredItems = useMemo(() => {
        if (!trimmedSearch) return launcherItems
        return launcherItems.filter((item) => item.label.toLowerCase().includes(trimmedSearch))
    }, [launcherItems, trimmedSearch])
    const pages = useMemo(() => paginateMobileLauncher(launcherItems, widgets), [launcherItems, widgets])
    const isSearching = trimmedSearch.length > 0

    const handleCarouselScroll = (event: UIEvent<HTMLDivElement>) => {
        const element = event.currentTarget
        if (!element.clientWidth) return

        const nextPage = Math.round(element.scrollLeft / element.clientWidth)
        setActivePageIndex(Math.max(0, Math.min(nextPage, pages.length - 1)))
    }

    useEffect(() => {
        setActivePageIndex(0)
    }, [pages.length])

    const openWindowCount = openWindows.length

    return (
        <section className="desktop-ui__mobile-launcher" aria-label={`${title} app launcher`}>
            <MobileStatusBar
                rightSlot={
                    <>
                        {onViewWebsite && (
                            <button
                                className="desktop-ui__mobile-status-button"
                                type="button"
                                aria-label="View as website"
                                onClick={onViewWebsite}
                            >
                                <DesktopIconView icon="globe" size={18} variant="inline" />
                            </button>
                        )}
                        {openWindowCount > 0 && (
                            <button
                                className="desktop-ui__mobile-status-button"
                                type="button"
                                aria-label={`Open active windows, ${openWindowCount} active`}
                                onClick={onOpenWindows}
                            >
                                <DesktopIconView icon="windows" size={18} variant="inline" />
                                <strong aria-hidden="true">{openWindowCount}</strong>
                            </button>
                        )}
                    </>
                }
            />

            <div className="desktop-ui__field desktop-ui__mobile-spotlight" role="search">
                <DesktopIconView icon="search" size={15} variant="inline" />
                <input
                    type="search"
                    inputMode="search"
                    placeholder="Search apps and files"
                    aria-label="Search apps and files"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    enterKeyHint="search"
                />
                {searchQuery && (
                    <button
                        type="button"
                        className="desktop-ui__mobile-spotlight-clear"
                        aria-label="Clear search"
                        onClick={() => setSearchQuery("")}
                    >
                        <DesktopIconView icon="close" size={14} variant="inline" />
                    </button>
                )}
            </div>

            {isSearching ? (
                <div className="desktop-ui__mobile-search-results" aria-label="Search results">
                    {filteredItems.length > 0 ? (
                        <div className="desktop-ui__mobile-launcher-page is-search">
                            {filteredItems.map((item) => (
                                <MobileLauncherIcon
                                    badgeCount={countItemWindows(openWindows, item)}
                                    isActive={windowMatchesItem(focusedWindow, item)}
                                    item={item}
                                    key={item.id}
                                    onOpenItem={onOpenItem}
                                />
                            ))}
                        </div>
                    ) : (
                        <p className="desktop-ui__mobile-empty">No matches for "{searchQuery}".</p>
                    )}
                </div>
            ) : pages.length > 0 ? (
                <div
                    className="desktop-ui__mobile-carousel"
                    aria-label="Apps and files"
                    onScroll={handleCarouselScroll}
                >
                    {pages.map((page, pageIndex) => (
                        <div
                            className="desktop-ui__mobile-launcher-page"
                            key={pageIndex}
                            role="group"
                            aria-label={`Launcher page ${pageIndex + 1} of ${pages.length}`}
                        >
                            {page.widgets.map((widget) => (
                                <DesktopWidgetFrame key={widget.id} widget={widget} />
                            ))}
                            {page.items.map((item) => (
                                <MobileLauncherIcon
                                    badgeCount={countItemWindows(openWindows, item)}
                                    isActive={windowMatchesItem(focusedWindow, item)}
                                    item={item}
                                    key={item.id}
                                    onOpenItem={onOpenItem}
                                />
                            ))}
                        </div>
                    ))}
                </div>
            ) : (
                <p className="desktop-ui__mobile-empty">No desktop items.</p>
            )}

            {!isSearching && pages.length > 1 && (
                <div className="desktop-ui__mobile-page-dots" aria-hidden="true">
                    {pages.map((_, index) => (
                        <span className={index === activePageIndex ? "is-active" : undefined} key={index} />
                    ))}
                </div>
            )}

            {dockItems.length > 0 && (
                <nav className="desktop-ui__mobile-dock" aria-label="Pinned apps">
                    {dockItems.map((item) => {
                        const badgeCount = countItemWindows(openWindows, item)
                        return (
                            <button
                                className={[
                                    "desktop-ui__mobile-dock-item",
                                    windowMatchesItem(focusedWindow, item) ? "is-active" : "",
                                ]
                                    .filter(Boolean)
                                    .join(" ")}
                                key={item.id}
                                type="button"
                                aria-label={`Open ${item.label}`}
                                onClick={() => onOpenItem(item)}
                            >
                                <span className="desktop-ui__mobile-app-icon" aria-hidden="true">
                                    <DesktopIconView icon={item.icon} fallback="app" size={56} variant="tile" />
                                    {badgeCount > 0 && (
                                        <span className="desktop-ui__mobile-app-badge" aria-hidden="true">
                                            {badgeCount}
                                        </span>
                                    )}
                                </span>
                            </button>
                        )
                    })}
                </nav>
            )}

            <MobileHomeIndicator />
        </section>
    )
}

interface MobileLauncherIconProps {
    badgeCount: number
    isActive: boolean
    item: MobileLauncherItem
    onOpenItem: (item: DesktopItem) => void
}

function MobileLauncherIcon({ badgeCount, isActive, item, onOpenItem }: MobileLauncherIconProps) {
    return (
        <button
            className={["desktop-ui__mobile-launcher-item", isActive ? "is-active" : ""].filter(Boolean).join(" ")}
            type="button"
            onClick={() => onOpenItem(item)}
        >
            <span className="desktop-ui__mobile-app-icon" aria-hidden="true">
                <DesktopIconView icon={item.icon} fallback="app" size={56} variant="tile" />
                {badgeCount > 0 && (
                    <span className="desktop-ui__mobile-app-badge" aria-hidden="true">
                        {badgeCount}
                    </span>
                )}
            </span>
            <span>{item.label}</span>
        </button>
    )
}

interface MobileWindowFrameProps {
    window: DesktopWindow
}

function MobileWindowFrame({ window }: MobileWindowFrameProps) {
    const { apps, closeWindow, minimizeWindow, setActiveWindowsPanelOpen } = useDesktop()
    const { isFullscreen, isFullscreenSupported, toggleFullscreen } = useFullscreen()
    const app = apps.find((candidate) => candidate.id === window.appId)

    if (!app) return null

    const AppComponent = app.component

    return (
        <section className="desktop-ui__mobile-window" aria-label={window.title}>
            <MobileStatusBar
                variant="window"
                rightSlot={
                    <div className="desktop-ui__mobile-window-actions">
                        <button
                            className="desktop-ui__mobile-status-button"
                            type="button"
                            aria-label="Open active windows"
                            onClick={() => setActiveWindowsPanelOpen(true)}
                        >
                            <DesktopIconView icon="windows" size={16} variant="inline" />
                        </button>
                        {isFullscreenSupported && (
                            <button
                                className="desktop-ui__mobile-status-button"
                                type="button"
                                aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                                aria-pressed={isFullscreen}
                                onClick={toggleFullscreen}
                            >
                                <DesktopIconView
                                    icon={isFullscreen ? "fullscreen-exit" : "fullscreen"}
                                    size={14}
                                    variant="inline"
                                />
                            </button>
                        )}
                        <button
                            className="desktop-ui__mobile-status-button is-danger"
                            type="button"
                            aria-label={`Close ${window.title}`}
                            onClick={() => closeWindow(window.id)}
                        >
                            <DesktopIconView icon="close" size={16} variant="inline" />
                        </button>
                    </div>
                }
            />
            <div className="desktop-ui__mobile-window-title-bar" aria-hidden="true">
                <DesktopIconView icon={window.icon} fallback="app" size={16} variant="inline" />
                <strong>{window.title}</strong>
            </div>
            <div className="desktop-ui__mobile-window-body">
                <AppComponent windowId={window.id} data={window.data} />
            </div>
            <MobileHomeIndicator
                onActivate={() => minimizeWindow(window.id)}
                label={`Return to home from ${window.title}`}
            />
        </section>
    )
}

interface MobileTaskSwitcherProps {
    windows: DesktopWindow[]
    onCloseAll: () => void
    onCloseWindow: (windowId: string) => void
    onRestoreWindow: (windowId: string) => void
}

function MobileTaskSwitcher({ windows, onCloseAll, onCloseWindow, onRestoreWindow }: MobileTaskSwitcherProps) {
    const { activeWindowsPanelOpen, focusedWindow, setActiveWindowsPanelOpen } = useDesktop()

    if (!activeWindowsPanelOpen) return null

    return (
        <div className="desktop-ui__mobile-sheet-layer" role="presentation">
            <button
                className="desktop-ui__mobile-sheet-backdrop"
                type="button"
                aria-label="Close active windows"
                onClick={() => setActiveWindowsPanelOpen(false)}
            />
            <aside className="desktop-ui__mobile-sheet" role="dialog" aria-modal="true" aria-label="Active windows">
                <span className="desktop-ui__mobile-sheet-handle" aria-hidden="true" />
                <header className="desktop-ui__mobile-sheet-header">
                    <div>
                        <h2>Windows</h2>
                        <p>{windows.length} active tasks</p>
                    </div>
                    <button
                        className="desktop-ui__icon-button"
                        type="button"
                        aria-label="Close active windows"
                        onClick={() => setActiveWindowsPanelOpen(false)}
                    >
                        <DesktopIconView icon="close" size={18} variant="inline" />
                    </button>
                </header>
                <div className="desktop-ui__mobile-window-list">
                    {windows.map((window) => (
                        <div
                            className={[
                                "desktop-ui__mobile-window-row",
                                focusedWindow?.id === window.id ? "is-active" : "",
                            ]
                                .filter(Boolean)
                                .join(" ")}
                            key={window.id}
                        >
                            <button
                                type="button"
                                onClick={() => {
                                    onRestoreWindow(window.id)
                                    setActiveWindowsPanelOpen(false)
                                }}
                            >
                                <span aria-hidden="true">
                                    <DesktopIconView icon={window.icon} fallback="app" size={18} variant="inline" />
                                </span>
                                <span>
                                    <strong>{window.title}</strong>
                                    <small>{getWindowStatusLabel(window)}</small>
                                </span>
                                {focusedWindow?.id === window.id && (
                                    <DesktopIconView icon="check" size={16} variant="inline" />
                                )}
                            </button>
                            <button
                                className="desktop-ui__mobile-window-close"
                                type="button"
                                aria-label={`Close ${window.title}`}
                                onClick={() => onCloseWindow(window.id)}
                            >
                                <DesktopIconView icon="close" size={16} variant="inline" />
                            </button>
                        </div>
                    ))}
                    {windows.length === 0 && <p className="desktop-ui__muted text-desk-muted">No active windows.</p>}
                </div>
                <footer className="desktop-ui__mobile-sheet-footer">
                    <button
                        className="desktop-ui__button"
                        type="button"
                        disabled={windows.length === 0}
                        onClick={onCloseAll}
                    >
                        Close all
                    </button>
                </footer>
            </aside>
        </div>
    )
}
