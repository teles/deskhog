import { ActiveWindowsPanel } from "./ActiveWindowsPanel"
import { DesktopSurface } from "./DesktopSurface"
import { Dock } from "./Dock"
import { Taskbar } from "./Taskbar"
import { WindowFrame } from "./WindowFrame"
import { useDesktop } from "../DesktopContext"

export function DesktopShell() {
    const { wallpaper, windows, workspaceRef } = useDesktop()

    return (
        <div
            className={`desktop-ui desktop-ui--wallpaper-${wallpaper} fixed inset-0 flex flex-col overscroll-none [-webkit-tap-highlight-color:transparent] text-desk-text select-none`}
        >
            <Taskbar />
            <main className="desktop-ui__workspace relative flex-1 min-h-0 overflow-hidden" ref={workspaceRef}>
                <DesktopSurface />
                {windows.map((window) => (
                    <WindowFrame key={window.id} window={window} />
                ))}
                <ActiveWindowsPanel />
                <Dock />
            </main>
        </div>
    )
}
