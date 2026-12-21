import type { DesktopIcon } from "./types"

export interface DesktopMenuActionItem {
    type?: "item"
    id?: string
    label: string
    icon?: DesktopIcon
    shortcut?: string
    disabled?: boolean
    checked?: boolean
    variant?: "default" | "danger"
    onSelect?: () => void
}

export interface DesktopMenuSubmenuItem {
    type: "submenu"
    id?: string
    label: string
    icon?: DesktopIcon
    shortcut?: string
    disabled?: boolean
    checked?: boolean
    variant?: "default" | "danger"
    items: DesktopMenuItem[]
}

export interface DesktopMenuSeparatorItem {
    type: "separator"
    id?: string
}

export type DesktopMenuItem = DesktopMenuActionItem | DesktopMenuSubmenuItem | DesktopMenuSeparatorItem

export interface DesktopMenu {
    label: string
    items: DesktopMenuItem[]
}
