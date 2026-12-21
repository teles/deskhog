import {
    buildDesktopFileTree,
    markdownToDesktopFile,
    type DesktopApp,
    type DesktopAppDefinition,
    type DesktopContextMenus,
    type DesktopFileDefinition,
    type DesktopFileInput,
    type DesktopFileViewerDefinition,
} from "../desktop-ui"
import { resolveContentIcon } from "./icons"

interface DesktopContentModule {
    desktopApp?: DesktopAppDefinition
    desktopApps?: DesktopAppDefinition[]
    desktopFile?: DesktopFileDefinition
    desktopFiles?: DesktopFileDefinition[]
    fileViewers?: DesktopFileViewerDefinition[]
}

const markdownModules = import.meta.glob<string>("./items/**/*.md", {
    eager: true,
    import: "default",
    query: "?raw",
})

const contentModules = import.meta.glob<DesktopContentModule>("./items/**/*.{ts,tsx}", {
    eager: true,
})

function sourcePath(path: string) {
    return path.replace("./items/", "")
}

function sortByOrder<T extends { name: string; order?: number }>(items: T[]): T[] {
    return [...items].sort((left, right) => {
        const order = (left.order ?? 1000) - (right.order ?? 1000)
        return order === 0 ? left.name.localeCompare(right.name, undefined, { sensitivity: "base" }) : order
    })
}

function resolveApp(app: DesktopAppDefinition): DesktopApp {
    const { icon, order: _order, ...rest } = app
    return {
        ...rest,
        icon: resolveContentIcon(icon, 32),
    }
}

function resolveFile(file: DesktopFileDefinition): DesktopFileInput {
    const { icon, order: _order, folder: _folder, children, ...rest } = file
    return {
        ...rest,
        icon: resolveContentIcon(icon, 32),
        children: children?.map(resolveFile),
    }
}

const markdownFiles = Object.entries(markdownModules).map(([path, source]) =>
    markdownToDesktopFile(source, sourcePath(path))
)

const moduleValues = Object.values(contentModules)
const appDefinitions = moduleValues.flatMap((module) => [
    ...(module.desktopApp ? [module.desktopApp] : []),
    ...(module.desktopApps || []),
])
const fileDefinitions = moduleValues.flatMap((module) => [
    ...(module.desktopFile ? [module.desktopFile] : []),
    ...(module.desktopFiles || []),
])

export const desktopApps = sortByOrder(appDefinitions).map(resolveApp)
export const desktopFiles = buildDesktopFileTree([...markdownFiles, ...fileDefinitions]).map(resolveFile)
export const desktopFileViewers = moduleValues.flatMap((module) => module.fileViewers || [])

export const desktopContextMenus: DesktopContextMenus = {
    desktop: (_target, desktop) => [
        {
            label: "Open Notes",
            icon: resolveContentIcon("notes", 14),
            onSelect: () => desktop.openApp("notes", { seed: "Opened from context menu" }),
        },
        {
            type: "submenu",
            label: "Open app",
            icon: resolveContentIcon("idea", 14),
            items: desktop.apps
                .filter((app) => app.showInTaskbar !== false)
                .map((app) => ({
                    label: app.name,
                    icon: app.icon,
                    onSelect: () => desktop.openApp(app.id),
                })),
        },
    ],
}
