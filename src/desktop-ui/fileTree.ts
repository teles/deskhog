import type { DesktopFile, DesktopFileInput, DesktopFileKind, DesktopFileSource } from "./types"

const extensionKinds: Record<string, DesktopFileKind> = {
    avi: "video",
    gif: "image",
    jpeg: "image",
    jpg: "image",
    m4a: "audio",
    md: "markdown",
    mov: "video",
    mp3: "audio",
    mp4: "video",
    ogg: "audio",
    pdf: "pdf",
    png: "image",
    txt: "text",
    wav: "audio",
    webm: "video",
    webp: "image",
}

export function inferFileKind(name: string, mimeType?: string, url?: string): DesktopFileKind {
    if (mimeType?.startsWith("image/")) return "image"
    if (mimeType?.startsWith("audio/")) return "audio"
    if (mimeType?.startsWith("video/")) return "video"
    if (mimeType === "application/pdf") return "pdf"
    if (mimeType === "text/markdown") return "markdown"
    if (mimeType?.startsWith("text/")) return "text"

    const extension = getNameExtension(name || url || "")
    if (extensionKinds[extension]) return extensionKinds[extension]
    if (url?.startsWith("http")) return "url"

    return "text"
}

function getNameExtension(name: string): string {
    const dotIndex = name.lastIndexOf(".")
    return dotIndex >= 0 ? name.slice(dotIndex + 1).toLowerCase() : ""
}

function slugFileSegment(segment: string): string {
    return segment
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
}

function uniqueFileId(baseId: string, seenIds: Set<string>): string {
    const seed = baseId || "file"
    let id = seed
    let suffix = 2

    while (seenIds.has(id)) {
        id = `${seed}-${suffix}`
        suffix += 1
    }

    seenIds.add(id)
    return id
}

export function normalizeFileTree(
    files: DesktopFileInput[],
    parentPath: string[] = [],
    seenIds = new Set<string>()
): DesktopFile[] {
    return files.map((file) => {
        const path = [...parentPath, file.name]
        const children = file.children ? normalizeFileTree(file.children, path, seenIds) : undefined
        const kind = file.kind || (file.children ? "folder" : inferFileKind(file.name, file.mimeType, file.url))
        const generatedId = path.map(slugFileSegment).filter(Boolean).join("/")
        const id = uniqueFileId(file.id || generatedId, seenIds)

        return {
            ...file,
            id,
            kind,
            children,
        }
    })
}

export async function resolveFileSource(source: DesktopFileSource): Promise<DesktopFile[]> {
    const files = Array.isArray(source) ? source : typeof source === "function" ? await source() : await source.load()
    return normalizeFileTree(files)
}

export function findFile(files: DesktopFile[], id: string): DesktopFile | undefined {
    for (const file of files) {
        if (file.id === id) return file
        if (file.children) {
            const found = findFile(file.children, id)
            if (found) return found
        }
    }

    return undefined
}

export function findParentFolder(files: DesktopFile[], id: string, parent?: DesktopFile): DesktopFile | undefined {
    for (const file of files) {
        if (file.id === id) return parent
        if (file.children) {
            const found = findParentFolder(file.children, id, file)
            if (found) return found
        }
    }

    return undefined
}

export function getFilePath(files: DesktopFile[], id: string): DesktopFile[] {
    for (const file of files) {
        if (file.id === id) return [file]
        if (file.children) {
            const childPath = getFilePath(file.children, id)
            if (childPath.length > 0) return [file, ...childPath]
        }
    }

    return []
}

export function getFolderChildren(files: DesktopFile[], folderId?: string): DesktopFile[] {
    if (!folderId) return files

    const folder = findFile(files, folderId)
    return folder?.kind === "folder" ? folder.children || [] : []
}

export function getFileExtension(file: DesktopFile): string {
    return getNameExtension(file.name) || file.kind
}

export function walkFolders(files: DesktopFile[]): DesktopFile[] {
    return files.flatMap((file) => {
        if (file.kind !== "folder") return []
        return [file, ...walkFolders(file.children || [])]
    })
}

export function flattenFiles(files: DesktopFile[]): DesktopFile[] {
    return files.flatMap((file) => [file, ...(file.children ? flattenFiles(file.children) : [])])
}

export function listFiles(
    files: DesktopFile[],
    options: { folderId?: string; recursive?: boolean } = {}
): DesktopFile[] {
    const children = getFolderChildren(files, options.folderId)
    return options.recursive ? flattenFiles(children) : children
}

export function searchFiles(files: DesktopFile[], query: string): DesktopFile[] {
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) return []

    return flattenFiles(files).filter((file) => {
        return (
            file.name.toLowerCase().includes(normalizedQuery) ||
            file.kind.includes(normalizedQuery) ||
            Object.values(file.metadata || {}).some((value) => value.toLowerCase().includes(normalizedQuery))
        )
    })
}

export function sortFiles(files: DesktopFile[]): DesktopFile[] {
    return [...files].sort((left, right) => {
        if (left.kind === "folder" && right.kind !== "folder") return -1
        if (left.kind !== "folder" && right.kind === "folder") return 1
        return left.name.localeCompare(right.name, undefined, { sensitivity: "base" })
    })
}
