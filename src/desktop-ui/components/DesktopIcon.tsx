import { useEffect, useRef, useState } from "react"
import { useDesktop } from "../DesktopContext"
import type { DesktopItem, DesktopPoint } from "../types"
import { clamp } from "../utils"
import { DesktopIconView } from "./DesktopIconView"

interface DesktopIconProps {
    item: DesktopItem
    index: number
    isSelected: boolean
    resetSignal: number
    onSelect: () => void
    onActivate: () => void
    onContextMenu?: (event: React.MouseEvent<HTMLButtonElement>) => void
}

const iconSize = { width: 96, height: 86 }

function getDefaultIconPosition(index: number): DesktopPoint {
    const column = Math.floor(index / 7)
    const row = index % 7
    return {
        x: 18 + column * 112,
        y: 18 + row * 94,
    }
}

export function DesktopIcon({
    index,
    isSelected,
    item,
    onActivate,
    onContextMenu,
    onSelect,
    resetSignal,
}: DesktopIconProps) {
    const { getWorkspaceBounds, settings } = useDesktop()
    const storageKey = `${settings.storageKey}:icon:${item.id}`
    const [position, setPosition] = useState<DesktopPoint>(() => {
        try {
            const saved = localStorage.getItem(storageKey)
            return saved ? JSON.parse(saved) : getDefaultIconPosition(index)
        } catch {
            return getDefaultIconPosition(index)
        }
    })
    const [dragging, setDragging] = useState(false)
    const dragStartRef = useRef<{ pointer: DesktopPoint; position: DesktopPoint }>()
    const movedRef = useRef(false)
    const lastClickRef = useRef(0)

    useEffect(() => {
        localStorage.setItem(storageKey, JSON.stringify(position))
    }, [position, storageKey])

    useEffect(() => {
        if (resetSignal === 0) return
        setPosition(getDefaultIconPosition(index))
    }, [index, resetSignal])

    const openMaybe = () => {
        // On touch (coarse pointer) devices, single-tap always opens.
        const isTouch = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches
        if (settings.openOnSingleClick || isTouch) {
            onActivate()
            return
        }

        const now = Date.now()
        if (now - lastClickRef.current < 420) {
            onActivate()
        }
        lastClickRef.current = now
    }

    const onPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        onSelect()
        movedRef.current = false
        dragStartRef.current = {
            pointer: { x: event.clientX, y: event.clientY },
            position,
        }
    }

    const onPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
        if (!dragStartRef.current) return
        const delta = {
            x: event.clientX - dragStartRef.current.pointer.x,
            y: event.clientY - dragStartRef.current.pointer.y,
        }

        if (Math.abs(delta.x) < 4 && Math.abs(delta.y) < 4) return

        movedRef.current = true
        setDragging(true)
        const bounds = getWorkspaceBounds()
        setPosition({
            x: clamp(dragStartRef.current.position.x + delta.x, 0, Math.max(0, bounds.width - iconSize.width)),
            y: clamp(dragStartRef.current.position.y + delta.y, 0, Math.max(0, bounds.height - iconSize.height)),
        })
    }

    const onPointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
        event.currentTarget.releasePointerCapture(event.pointerId)
        dragStartRef.current = undefined
        setDragging(false)
        if (!movedRef.current) openMaybe()
        window.setTimeout(() => {
            movedRef.current = false
        }, 0)
    }

    return (
        <button
            aria-pressed={isSelected}
            aria-label={item.label}
            data-icon-id={item.id}
            role="gridcell"
            className={[
                "desktop-ui__desktop-icon",
                isSelected ? "is-selected" : "",
                dragging ? "is-dragging" : "",
            ].join(" ")}
            onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault()
                    onActivate()
                }
            }}
            onFocus={onSelect}
            onContextMenu={onContextMenu}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
            type="button"
        >
            <span className="desktop-ui__desktop-icon-glyph">
                <DesktopIconView icon={item.icon} fallback="app" size={40} variant="tile" />
            </span>
            <span className="desktop-ui__desktop-icon-label">{item.label}</span>
        </button>
    )
}
