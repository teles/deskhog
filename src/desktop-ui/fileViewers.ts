import type { DesktopFile, DesktopFileViewerDefinition, DesktopFileViewerMap } from "./types"
import { getFileExtension } from "./fileTree"

function matchesValue<T>(candidate: T | T[] | undefined, value: T): boolean {
    if (!candidate) return false
    return Array.isArray(candidate) ? candidate.includes(value) : candidate === value
}

function matchesExtension(candidate: string | string[] | undefined, extension: string): boolean {
    if (!candidate) return false
    const normalized = extension.toLowerCase()
    const candidates = Array.isArray(candidate) ? candidate : [candidate]
    return candidates.some((item) => item.replace(/^\./, "").toLowerCase() === normalized)
}

function matchesMimeType(candidate: DesktopFileViewerDefinition["mimeType"], mimeType: string | undefined): boolean {
    if (typeof candidate === "function") return candidate(mimeType)
    if (!mimeType || !candidate) return false
    return matchesValue(candidate, mimeType)
}

export function resolveFileViewer(
    file: DesktopFile,
    viewers: DesktopFileViewerMap,
    registry: DesktopFileViewerDefinition[] = []
) {
    return (
        registry.find((viewer) => {
            return (
                matchesValue(viewer.kind, file.kind) ||
                matchesExtension(viewer.extension, getFileExtension(file)) ||
                matchesMimeType(viewer.mimeType, file.mimeType)
            )
        })?.component || viewers[file.kind]
    )
}
