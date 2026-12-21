import {
    FcCamera,
    FcCommandLine,
    FcDataSheet,
    FcEditImage,
    FcFile,
    FcFolder,
    FcGlobe,
    FcGrid,
    FcIdea,
    FcInfo,
    FcOpenedFolder,
    FcPuzzle,
    FcReadingEbook,
    FcServices,
    FcTodoList,
} from "react-icons/fc"
import type { ReactNode } from "react"

const icons = {
    app: FcServices,
    camera: FcCamera,
    command: FcCommandLine,
    csv: FcDataSheet,
    docs: FcReadingEbook,
    edit: FcEditImage,
    file: FcFile,
    folder: FcFolder,
    game: FcPuzzle,
    grid: FcGrid,
    idea: FcIdea,
    info: FcInfo,
    link: FcGlobe,
    notes: FcTodoList,
    openFolder: FcOpenedFolder,
    settings: FcServices,
}

export type DesktopIconToken = keyof typeof icons

export function resolveContentIcon(icon: ReactNode | string | undefined, size = 32): ReactNode | undefined {
    if (!icon) return undefined
    if (typeof icon !== "string") return icon

    const Icon = icons[icon as DesktopIconToken] || FcServices
    return <Icon size={size} />
}
