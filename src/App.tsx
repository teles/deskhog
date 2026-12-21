import { DesktopProvider, ResponsiveDesktopShell } from "./desktop-ui"
import { desktopApps, desktopContextMenus, desktopFiles, desktopFileViewers } from "./desktop-content/registry"

export default function App() {
    return (
        <DesktopProvider
            apps={desktopApps}
            contextMenus={desktopContextMenus}
            fileViewerRegistry={desktopFileViewers}
            files={desktopFiles}
            settings={{
                title: "Teles OS",
                storageKey: "web-desktop-ui-demo",
                wallpaper: "misty-valley",
                openOnSingleClick: false,
            }}
        >
            <ResponsiveDesktopShell />
        </DesktopProvider>
    )
}
