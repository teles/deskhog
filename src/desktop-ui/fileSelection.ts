import type { DesktopFile } from "./types"

export function uniqueSelection(ids: string[]): string[] {
    return Array.from(new Set(ids))
}

export function toggleFileSelection(selectedIds: string[], fileId: string): string[] {
    if (selectedIds.includes(fileId)) {
        return selectedIds.filter((id) => id !== fileId)
    }

    return [...selectedIds, fileId]
}

export function getFileSelectionRange(files: DesktopFile[], anchorId: string | undefined, targetId: string): string[] {
    const targetIndex = files.findIndex((file) => file.id === targetId)
    if (!anchorId || targetIndex < 0) return targetIndex >= 0 ? [targetId] : []

    const anchorIndex = files.findIndex((file) => file.id === anchorId)
    if (anchorIndex < 0) return [targetId]

    const start = Math.min(anchorIndex, targetIndex)
    const end = Math.max(anchorIndex, targetIndex)
    return files.slice(start, end + 1).map((file) => file.id)
}

export function mergeFileSelection(selectedIds: string[], nextIds: string[]): string[] {
    return uniqueSelection([...selectedIds, ...nextIds])
}
