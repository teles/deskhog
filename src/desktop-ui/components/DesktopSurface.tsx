import { useCallback, useMemo, useRef, useState } from "react"
import { DesktopContextMenu } from "./DesktopContextMenu"
import { DesktopIcon } from "./DesktopIcon"
import { useDesktop } from "../DesktopContext"
import { getDesktopItems } from "../desktopItems"
import { findFile } from "../fileTree"
import type { DesktopContextMenuTarget, DesktopItem } from "../types"

export function DesktopSurface() {
    const { apps, files, openApp, openFile, settings } = useDesktop()
    const [selectedItemId, setSelectedItemId] = useState<string>()
    const [contextMenu, setContextMenu] = useState<{ x: number; y: number; target: DesktopContextMenuTarget }>()
    const [resetSignal, setResetSignal] = useState(0)
    const surfaceRef = useRef<HTMLDivElement>(null)

    const items = useMemo<DesktopItem[]>(() => getDesktopItems(apps, files), [apps, files])

    const activateItem = useCallback(
        (item: DesktopItem) => {
            if (item.kind === "app" && item.appId) openApp(item.appId)
            if (item.kind === "file" && item.fileId) openFile(item.fileId)
        },
        [openApp, openFile]
    )

    const focusIconAt = useCallback((id: string) => {
        const node = surfaceRef.current?.querySelector<HTMLButtonElement>(`[data-icon-id="${CSS.escape(id)}"]`)
        node?.focus()
    }, [])

    const onKeyDown = useCallback(
        (event: React.KeyboardEvent<HTMLDivElement>) => {
            if (items.length === 0) return
            const currentIndex = items.findIndex((item) => item.id === selectedItemId)
            const safeIndex = currentIndex < 0 ? 0 : currentIndex

            let nextIndex = safeIndex
            switch (event.key) {
                case "ArrowDown":
                    nextIndex = Math.min(items.length - 1, safeIndex + 1)
                    break
                case "ArrowUp":
                    nextIndex = Math.max(0, safeIndex - 1)
                    break
                case "ArrowRight":
                    nextIndex = Math.min(items.length - 1, safeIndex + 7)
                    break
                case "ArrowLeft":
                    nextIndex = Math.max(0, safeIndex - 7)
                    break
                case "Home":
                    nextIndex = 0
                    break
                case "End":
                    nextIndex = items.length - 1
                    break
                default:
                    return
            }

            event.preventDefault()
            const next = items[nextIndex]
            if (next) {
                setSelectedItemId(next.id)
                focusIconAt(next.id)
            }
        },
        [items, selectedItemId, focusIconAt]
    )

    const onContextMenu = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
        const target = event.target as HTMLElement
        if (target.closest(".desktop-ui__desktop-icon")) return

        event.preventDefault()
        setSelectedItemId(undefined)
        const bounds = event.currentTarget.getBoundingClientRect()
        setContextMenu({
            x: event.clientX - bounds.left,
            y: event.clientY - bounds.top,
            target: { type: "desktop", point: { x: event.clientX - bounds.left, y: event.clientY - bounds.top } },
        })
    }, [])

    const openItemContextMenu = useCallback(
        (event: React.MouseEvent<HTMLButtonElement>, item: DesktopItem) => {
            if (item.kind !== "file" || !item.fileId) return

            const file = findFile(files, item.fileId)
            if (!file) return

            event.preventDefault()
            event.stopPropagation()
            setSelectedItemId(item.id)
            const bounds = surfaceRef.current?.getBoundingClientRect()
            setContextMenu({
                x: event.clientX - (bounds?.left || 0),
                y: event.clientY - (bounds?.top || 0),
                target: {
                    type: "file",
                    file,
                    point: { x: event.clientX - (bounds?.left || 0), y: event.clientY - (bounds?.top || 0) },
                },
            })
        },
        [files]
    )

    const resetIcons = useCallback(() => {
        for (const item of items) {
            localStorage.removeItem(`${settings.storageKey}:icon:${item.id}`)
        }
        setResetSignal((value) => value + 1)
    }, [items, settings.storageKey])

    return (
        <div
            className="desktop-ui__surface absolute inset-0"
            aria-label="Desktop"
            role="grid"
            ref={surfaceRef}
            onClick={() => setContextMenu(undefined)}
            onContextMenu={onContextMenu}
            onKeyDown={onKeyDown}
        >
            {items.map((item, index) => (
                <DesktopIcon
                    index={index}
                    item={item}
                    isSelected={selectedItemId === item.id}
                    key={item.id}
                    resetSignal={resetSignal}
                    onActivate={() => activateItem(item)}
                    onContextMenu={(event) => openItemContextMenu(event, item)}
                    onSelect={() => setSelectedItemId(item.id)}
                />
            ))}
            {contextMenu && (
                <DesktopContextMenu
                    x={contextMenu.x}
                    y={contextMenu.y}
                    target={contextMenu.target}
                    onClose={() => setContextMenu(undefined)}
                    onResetIcons={resetIcons}
                />
            )}
        </div>
    )
}
