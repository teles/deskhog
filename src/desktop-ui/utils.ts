import type { DesktopPoint, DesktopSize } from "./types"

export function clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max)
}

export function createWindowId(prefix: string): string {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function mergeSize(base: DesktopSize, override?: Partial<DesktopSize>): DesktopSize {
    return {
        width: override?.width ?? base.width,
        height: override?.height ?? base.height,
    }
}

export function mergePoint(base: DesktopPoint, override?: Partial<DesktopPoint>): DesktopPoint {
    return {
        x: override?.x ?? base.x,
        y: override?.y ?? base.y,
    }
}

/**
 * How far a box must move left/up to fit inside `bounds`, never pushing its
 * top-left corner past `margin`.
 */
export function getOverflowOffset(box: DesktopPoint & DesktopSize, bounds: DesktopSize, margin = 8): DesktopPoint {
    return {
        x: Math.max(0, Math.min(box.x + box.width - (bounds.width - margin), box.x - margin)),
        y: Math.max(0, Math.min(box.y + box.height - (bounds.height - margin), box.y - margin)),
    }
}

export function isTypingTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false
    return Boolean(target.closest("input, textarea, select, [contenteditable='true']"))
}
