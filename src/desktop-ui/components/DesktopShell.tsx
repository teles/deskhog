import { ActiveWindowsPanel } from "./ActiveWindowsPanel"
import { DesktopSurface } from "./DesktopSurface"
import { DesktopWebsite } from "./DesktopWebsite"
import { DesktopWidgets } from "./DesktopWidgets"
import { Dock } from "./Dock"
import { Taskbar } from "./Taskbar"
import { WindowFrame } from "./WindowFrame"
import { useDesktop } from "../DesktopContext"
import { useWallpaperStyle } from "../useWallpaperStyle"

export function DesktopShell() {
    const { view, wallpaper, windows, workspaceRef } = useDesktop()
    const wallpaperStyle = useWallpaperStyle()

    if (view === "website") return <DesktopWebsite />

    return (
        <div
            className={`desktop-ui desktop-ui--wallpaper-${wallpaper} fixed inset-0 flex flex-col overscroll-none [-webkit-tap-highlight-color:transparent] text-desk-text select-none`}
            style={wallpaperStyle}
        >
            <Taskbar />
            <main className="desktop-ui__workspace relative flex-1 min-h-0 overflow-hidden" ref={workspaceRef}>
                <DesktopSurface />
                <DesktopWidgets />
                {windows.map((window) => (
                    <WindowFrame key={window.id} window={window} />
                ))}
                <ActiveWindowsPanel />
                <Dock />
            </main>
        </div>
    )
}
