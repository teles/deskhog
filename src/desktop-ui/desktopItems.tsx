import { FcFile, FcOpenedFolder } from "react-icons/fc"
import { findFile } from "./fileTree"
import type { DesktopApp, DesktopDockEntry, DesktopFile, DesktopItem } from "./types"

const defaultDockSize = 4

export function appToDesktopItem(app: DesktopApp): DesktopItem {
    return {
        id: `app:${app.id}`,
        appId: app.id,
        label: app.name,
        icon: app.icon,
        kind: "app",
    }
}

export function fileToDesktopItem(file: DesktopFile): DesktopItem {
    return {
        id: `file:${file.id}`,
        fileId: file.id,
        label: file.name,
        icon: file.icon || (file.kind === "folder" ? <FcOpenedFolder size={30} /> : <FcFile size={30} />),
        kind: "file",
    }
}

export function getDesktopItems(apps: DesktopApp[], files: DesktopFile[]): DesktopItem[] {
    return [
        ...apps.filter((app) => app.showOnDesktop !== false).map(appToDesktopItem),
        ...files.filter((file) => file.showOnDesktop !== false).map(fileToDesktopItem),
    ]
}

/** Resolves an `app:<appId>` or `file:<fileId>` reference to a desktop item. */
export function resolveDesktopItem(id: string, apps: DesktopApp[], files: DesktopFile[]): DesktopItem | undefined {
    if (id.startsWith("app:")) {
        const app = apps.find((candidate) => candidate.id === id.slice("app:".length))
        return app && appToDesktopItem(app)
    }

    if (id.startsWith("file:")) {
        const file = findFile(files, id.slice("file:".length))
        return file && fileToDesktopItem(file)
    }

    return undefined
}

/**
 * Items for a dock: the configured entries in order, skipping unknown ids, or the first taskbar apps
 * when no entries are configured.
 */
export function getDockItems(
    entries: DesktopDockEntry[] | undefined,
    apps: DesktopApp[],
    files: DesktopFile[]
): DesktopItem[] {
    if (!entries) {
        return apps
            .filter((app) => app.showInTaskbar !== false)
            .slice(0, defaultDockSize)
            .map(appToDesktopItem)
    }

    return entries.flatMap((entry) => {
        const { id, label, icon } = typeof entry === "string" ? { id: entry, label: undefined, icon: undefined } : entry
        const item = resolveDesktopItem(id, apps, files)
        if (!item) return []
        return [{ ...item, label: label ?? item.label, icon: icon ?? item.icon }]
    })
}
