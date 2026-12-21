import { DesktopProvider, ResponsiveDesktopShell, desktopThemes } from "./desktop-ui"
import {
    desktopApps,
    desktopContextMenus,
    desktopFiles,
    desktopFileViewers,
    desktopWidgets,
} from "./desktop-content/registry"
import { desktopSettings } from "./desktop-content/settings"

export default function App() {
    return (
        <DesktopProvider
            apps={desktopApps}
            contextMenus={desktopContextMenus}
            fileViewerRegistry={desktopFileViewers}
            files={desktopFiles}
            settings={desktopSettings}
            themes={desktopThemes}
            widgets={desktopWidgets}
        >
            <ResponsiveDesktopShell />
        </DesktopProvider>
    )
}
