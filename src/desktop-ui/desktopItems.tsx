import { FcFile, FcOpenedFolder } from "react-icons/fc"
import type { DesktopApp, DesktopFile, DesktopItem } from "./types"

export function getDesktopItems(apps: DesktopApp[], files: DesktopFile[]): DesktopItem[] {
    const appItems = apps
        .filter((app) => app.showOnDesktop !== false)
        .map((app) => ({
            id: `app:${app.id}`,
            appId: app.id,
            label: app.name,
            icon: app.icon,
            kind: "app" as const,
        }))

    const fileItems = files
        .filter((file) => file.showOnDesktop !== false)
        .map((file) => ({
            id: `file:${file.id}`,
            fileId: file.id,
            label: file.name,
            icon: file.icon || (file.kind === "folder" ? <FcOpenedFolder size={30} /> : <FcFile size={30} />),
            kind: "file" as const,
        }))

    return [...appItems, ...fileItems]
}
