import { useEffect, useRef } from "react"
import { useDesktop } from "../DesktopContext"
import { DesktopIconView } from "./DesktopIconView"

export function ActiveWindowsPanel() {
    const {
        activeWindowsPanelOpen,
        closeAllWindows,
        closeWindow,
        focusedWindow,
        restoreWindow,
        setActiveWindowsPanelOpen,
        windows,
    } = useDesktop()
    const closeButtonRef = useRef<HTMLButtonElement>(null)
    const activeWindows = windows.filter((window) => window.status !== "closing")

    useEffect(() => {
        if (activeWindowsPanelOpen) closeButtonRef.current?.focus()
    }, [activeWindowsPanelOpen])

    if (!activeWindowsPanelOpen) return null

    return (
        <aside
            className="desktop-ui__panel absolute top-3 right-3 bottom-3 z-[1200] w-[min(360px,calc(100%-24px))] flex flex-col border border-desk-border-strong rounded-desk bg-desk-panel shadow-desk backdrop-blur-[18px]"
            aria-label="Active windows"
            role="dialog"
            aria-modal="false"
        >
            <header className="desktop-ui__panel-header flex items-center justify-between gap-2 p-2.5 border-b border-desk-border">
                <h2 className="m-0 text-[15px]">Active windows</h2>
                <button
                    ref={closeButtonRef}
                    aria-label="Close active windows panel"
                    className="desktop-ui__icon-button"
                    onClick={() => setActiveWindowsPanelOpen(false)}
                    type="button"
                >
                    <DesktopIconView icon="minimize" size={18} variant="inline" />
                </button>
            </header>

            <div className="desktop-ui__panel-body flex-1 min-h-0 overflow-auto p-2">
                {activeWindows.map((window) => (
                    <div
                        className={
                            focusedWindow?.id === window.id
                                ? "desktop-ui__panel-row grid gap-1.5 items-center rounded-md p-0.75 is-active"
                                : "desktop-ui__panel-row grid gap-1.5 items-center rounded-md p-0.75"
                        }
                        key={window.id}
                    >
                        <button
                            aria-pressed={focusedWindow?.id === window.id}
                            aria-label={`Focus ${window.title}`}
                            className="desktop-ui__panel-window-button"
                            onClick={() => restoreWindow(window.id)}
                            type="button"
                        >
                            <span aria-hidden="true">
                                <DesktopIconView icon={window.icon} fallback="app" size={18} variant="inline" />
                            </span>
                            <span>{window.title}</span>
                            <small>{window.status}</small>
                        </button>
                        <button
                            aria-label={`Close ${window.title}`}
                            className="desktop-ui__panel-close-button"
                            onClick={() => closeWindow(window.id)}
                            type="button"
                        >
                            <DesktopIconView icon="close" size={15} variant="inline" />
                        </button>
                    </div>
                ))}

                {activeWindows.length === 0 && <p className="desktop-ui__muted text-desk-muted">No active windows.</p>}
            </div>

            <footer className="desktop-ui__panel-footer flex items-center justify-end gap-2 p-2.5 border-t border-desk-border">
                <button
                    className="desktop-ui__button"
                    disabled={activeWindows.length === 0}
                    onClick={closeAllWindows}
                    type="button"
                >
                    Close all
                </button>
            </footer>
        </aside>
    )
}
