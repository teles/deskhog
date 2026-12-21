import { FcFile, FcOpenedFolder } from "react-icons/fc"
import type { DesktopApp } from "../types"
import { FileExplorerApp } from "./FileExplorerApp"
import { FileViewerApp } from "./FileViewerApp"

export const builtInApps: DesktopApp[] = [
    {
        id: "file-explorer",
        name: "Files",
        icon: <FcOpenedFolder size={18} />,
        component: FileExplorerApp,
        defaultSize: { width: 820, height: 560 },
        minSize: { width: 520, height: 340 },
        showOnDesktop: true,
        showInTaskbar: true,
    },
    {
        id: "file-viewer",
        name: "Viewer",
        icon: <FcFile size={18} />,
        component: FileViewerApp,
        defaultSize: { width: 760, height: 560 },
        minSize: { width: 420, height: 300 },
        showOnDesktop: false,
        showInTaskbar: false,
    },
]
