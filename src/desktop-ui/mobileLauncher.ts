import type { DesktopWidget, DesktopWidgetSize } from "./types"

/** The mobile launcher page is a grid of icon cells, four columns by five rows. */
export const mobileLauncherColumns = 4
export const mobileLauncherRows = 5
export const mobileLauncherPageSize = mobileLauncherColumns * mobileLauncherRows

/** One widget cell is two icon cells wide and two tall, so a small widget covers four icon cells. */
const widgetRows: Record<DesktopWidgetSize, number> = { small: 2, medium: 2, large: 4 }
const widgetCells: Record<DesktopWidgetSize, number> = { small: 4, medium: 8, large: 16 }

export interface MobileLauncherPage<T> {
    widgets: DesktopWidget[]
    items: T[]
}

/**
 * Splits the launcher into pages. Widgets shown on mobile go at the top of page one, in order, as long as they
 * fit in its rows (two small widgets share a row pair); the rest are left out. Items fill the cells left on page
 * one and then the following pages.
 */
export function paginateMobileLauncher<T>(items: T[], widgets: DesktopWidget[]): MobileLauncherPage<T>[] {
    const placed: DesktopWidget[] = []
    let rows = 0
    let cells = 0
    let openSmallSlot = false

    for (const widget of widgets) {
        if (widget.showOnMobile === false) continue
        const size = widget.size ?? "small"

        if (size === "small" && openSmallSlot) {
            openSmallSlot = false
        } else {
            if (rows + widgetRows[size] > mobileLauncherRows) continue
            rows += widgetRows[size]
            // Wider widgets leave an open slot beside an earlier small widget open: the grid fills it densely.
            if (size === "small") openSmallSlot = true
        }

        cells += widgetCells[size]
        placed.push(widget)
    }

    const firstPageSize = mobileLauncherPageSize - cells
    const pages: MobileLauncherPage<T>[] = []
    if (placed.length > 0 || items.length > 0) pages.push({ widgets: placed, items: items.slice(0, firstPageSize) })
    for (let index = firstPageSize; index < items.length; index += mobileLauncherPageSize) {
        pages.push({ widgets: [], items: items.slice(index, index + mobileLauncherPageSize) })
    }
    return pages
}
