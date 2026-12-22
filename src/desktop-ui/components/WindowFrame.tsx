import { useEffect, useMemo, useRef, useState } from "react"
import { DesktopContextMenu } from "./DesktopContextMenu"
import { useDesktop } from "../DesktopContext"
import type { DesktopPoint, DesktopSize, DesktopWindow } from "../types"
import { clamp } from "../utils"
import { DesktopIconView } from "./DesktopIconView"

interface WindowFrameProps {
    window: DesktopWindow
}

type ResizeDirection = "e" | "w" | "s" | "se" | "sw"

export function WindowFrame({ window }: WindowFrameProps) {
    const {
        apps,
        closeWindow,
        focusedWindow,
        focusWindow,
        getWorkspaceBounds,
        maximizeWindow,
        minimizeWindow,
        snapWindow,
        updateWindow,
        workspaceRef,
    } = useDesktop()
    const [snapPreview, setSnapPreview] = useState<"left" | "right">()
    const [contextMenu, setContextMenu] = useState<{ x: number; y: number }>()
    const [isAnimatingMaximize, setIsAnimatingMaximize] = useState(false)
    const prevMaximizedRef = useRef(window.isMaximized)
    const isMaximizeTransition = isAnimatingMaximize || prevMaximizedRef.current !== window.isMaximized
    const dragStartRef = useRef<{ pointer: DesktopPoint; position: DesktopPoint }>()

    useEffect(() => {
        if (prevMaximizedRef.current !== window.isMaximized) {
            prevMaximizedRef.current = window.isMaximized
            setIsAnimatingMaximize(true)
        }
    }, [window.isMaximized])
    const resizeStartRef = useRef<{
        pointer: DesktopPoint
        position: DesktopPoint
        size: DesktopSize
        direction: ResizeDirection
    }>()

    const app = useMemo(() => apps.find((candidate) => candidate.id === window.appId), [apps, window.appId])
    const isClosing = window.status === "closing"
    const isFocused = focusedWindow?.id === window.id
    const frameRef = useRef<HTMLElement>(null)

    // Move keyboard focus into the window when it becomes the active one, unless the app
    // already focused something inside it (e.g. an `autoFocus` input).
    useEffect(() => {
        const frame = frameRef.current
        if (!isFocused || !frame || frame.contains(document.activeElement)) return
        frame.focus({ preventScroll: true })
    }, [isFocused])

    if (window.status === "minimized") return null
    if (!app) return null

    const AppComponent = app.component

    const openWindowMenu = (clientX: number, clientY: number) => {
        const bounds = workspaceRef.current?.getBoundingClientRect()
        setContextMenu({
            x: clientX - (bounds?.left || 0),
            y: clientY - (bounds?.top || 0),
        })
    }

    const startDrag = (event: React.PointerEvent<HTMLElement>) => {
        if (window.isMaximized || isClosing) return
        focusWindow(window.id)
        event.currentTarget.setPointerCapture(event.pointerId)
        dragStartRef.current = {
            pointer: { x: event.clientX, y: event.clientY },
            position: window.position,
        }
    }

    const moveDrag = (event: React.PointerEvent<HTMLElement>) => {
        if (!dragStartRef.current || window.isMaximized || isClosing) return
        const bounds = getWorkspaceBounds()
        const delta = {
            x: event.clientX - dragStartRef.current.pointer.x,
            y: event.clientY - dragStartRef.current.pointer.y,
        }
        const nextPosition = {
            x: clamp(dragStartRef.current.position.x + delta.x, 0, Math.max(0, bounds.width - 120)),
            y: clamp(dragStartRef.current.position.y + delta.y, 0, Math.max(0, bounds.height - 44)),
        }

        const edgeThreshold = 28
        if (nextPosition.x <= edgeThreshold) {
            setSnapPreview("left")
        } else if (nextPosition.x + window.size.width >= bounds.width - edgeThreshold) {
            setSnapPreview("right")
        } else {
            setSnapPreview(undefined)
        }

        updateWindow(window.id, (current) => ({ ...current, position: nextPosition, isMaximized: false }))
    }

    const stopDrag = (event: React.PointerEvent<HTMLElement>) => {
        event.currentTarget.releasePointerCapture(event.pointerId)
        dragStartRef.current = undefined
        if (snapPreview) {
            snapWindow(window.id, snapPreview)
            setSnapPreview(undefined)
        }
    }

    const startResize = (event: React.PointerEvent<HTMLDivElement>, direction: ResizeDirection) => {
        if (!window.resizable || window.isMaximized || isClosing) return
        event.preventDefault()
        event.stopPropagation()
        event.currentTarget.setPointerCapture(event.pointerId)
        focusWindow(window.id)
        resizeStartRef.current = {
            pointer: { x: event.clientX, y: event.clientY },
            position: window.position,
            size: window.size,
            direction,
        }
    }

    const moveResize = (event: React.PointerEvent<HTMLDivElement>) => {
        if (!resizeStartRef.current) return
        const { direction, pointer, position, size } = resizeStartRef.current
        const bounds = getWorkspaceBounds()
        const delta = {
            x: event.clientX - pointer.x,
            y: event.clientY - pointer.y,
        }

        let nextWidth = size.width
        let nextHeight = size.height
        let nextX = position.x

        if (direction.includes("e")) {
            nextWidth = size.width + delta.x
        }
        if (direction.includes("w")) {
            nextWidth = size.width - delta.x
            nextX = position.x + (size.width - nextWidth)
        }
        if (direction.includes("s")) {
            nextHeight = size.height + delta.y
        }

        const maxWidth = Math.min(window.maxSize?.width || bounds.width, bounds.width - Math.max(0, nextX))
        const maxHeight = Math.min(window.maxSize?.height || bounds.height, bounds.height - position.y)
        nextWidth = clamp(nextWidth, window.minSize.width, maxWidth)
        nextHeight = clamp(nextHeight, window.minSize.height, maxHeight)
        nextX = clamp(nextX, 0, Math.max(0, position.x + size.width - window.minSize.width))

        updateWindow(window.id, (current) => ({
            ...current,
            isMaximized: false,
            position: { ...current.position, x: nextX },
            size: { width: nextWidth, height: nextHeight },
        }))
    }

    const stopResize = (event: React.PointerEvent<HTMLDivElement>) => {
        event.currentTarget.releasePointerCapture(event.pointerId)
        resizeStartRef.current = undefined
    }

    return (
        <>
            {snapPreview && <div className={`desktop-ui__snap-preview desktop-ui__snap-preview--${snapPreview}`} />}
            <section
                aria-label={window.title}
                aria-hidden={isClosing}
                ref={frameRef}
                tabIndex={-1}
                className={[
                    "desktop-ui__window",
                    isFocused ? "is-focused" : "",
                    window.isMaximized ? "is-maximized" : "",
                    isClosing ? "is-closing" : "",
                    isMaximizeTransition ? "is-maximizing" : "",
                    "absolute top-0 left-0 min-w-[220px] min-h-[180px] flex flex-col outline-none",
                    "overflow-hidden will-change-[transform,opacity]",
                ]
                    .filter(Boolean)
                    .join(" ")}
                onPointerDown={() => {
                    if (!isClosing) focusWindow(window.id)
                }}
                onTransitionEnd={(e) => {
                    if (e.target === e.currentTarget && e.propertyName === "transform") {
                        setIsAnimatingMaximize(false)
                    }
                }}
                style={{
                    width: window.size.width,
                    height: window.size.height,
                    transform: `translate(${window.position.x}px, ${window.position.y}px) scale(${isClosing ? 0.94 : 1})`,
                    zIndex: window.zIndex,
                }}
            >
                <header
                    className="desktop-ui__window-titlebar grid items-center gap-1.5 px-1 py-0.5 cursor-move touch-none"
                    onDoubleClick={() => {
                        if (!isClosing) maximizeWindow(window.id)
                    }}
                    onContextMenu={(event) => {
                        if (isClosing) return
                        event.preventDefault()
                        event.stopPropagation()
                        focusWindow(window.id)
                        openWindowMenu(event.clientX, event.clientY)
                    }}
                    onPointerDown={startDrag}
                    onPointerMove={moveDrag}
                    onPointerUp={stopDrag}
                >
                    <div
                        className="desktop-ui__window-menu flex items-center gap-1"
                        onDoubleClick={(event) => event.stopPropagation()}
                        onPointerDown={(event) => event.stopPropagation()}
                    >
                        <button
                            className="desktop-ui__icon-button"
                            type="button"
                            aria-label="Window menu"
                            onClick={(event) => {
                                if (isClosing) return
                                const bounds = event.currentTarget.getBoundingClientRect()
                                focusWindow(window.id)
                                openWindowMenu(bounds.left, bounds.bottom + 4)
                            }}
                        >
                            <DesktopIconView icon="menu" size={14} variant="inline" />
                        </button>
                    </div>
                    <div className="desktop-ui__window-title min-w-0 flex items-center gap-[7px]">
                        <span className="desktop-ui__window-title-icon">
                            <DesktopIconView icon={window.icon} fallback="app" size={16} variant="inline" />
                        </span>
                        <strong className="overflow-hidden text-ellipsis whitespace-nowrap">{window.title}</strong>
                    </div>
                    <div
                        className="desktop-ui__window-controls flex items-center gap-1"
                        onDoubleClick={(event) => event.stopPropagation()}
                        onPointerDown={(event) => event.stopPropagation()}
                    >
                        <button
                            title="Snap left"
                            className="desktop-ui__icon-button"
                            data-control="snap-left"
                            disabled={isClosing}
                            onClick={() => snapWindow(window.id, "left")}
                            type="button"
                        >
                            <DesktopIconView icon="chevron-left" size={15} variant="inline" />
                        </button>
                        <button
                            title="Snap right"
                            className="desktop-ui__icon-button"
                            data-control="snap-right"
                            disabled={isClosing}
                            onClick={() => snapWindow(window.id, "right")}
                            type="button"
                        >
                            <DesktopIconView icon="chevron-right" size={15} variant="inline" />
                        </button>
                        <button
                            title="Minimize"
                            className="desktop-ui__icon-button"
                            data-control="minimize"
                            disabled={isClosing}
                            onClick={() => minimizeWindow(window.id)}
                            type="button"
                        >
                            <DesktopIconView icon="minimize" size={15} variant="inline" />
                        </button>
                        <button
                            title="Maximize"
                            className="desktop-ui__icon-button"
                            data-control={window.isMaximized ? "restore" : "maximize"}
                            disabled={isClosing}
                            onClick={() => maximizeWindow(window.id)}
                            type="button"
                        >
                            <DesktopIconView
                                icon={window.isMaximized ? "restore" : "maximize"}
                                size={15}
                                variant="inline"
                            />
                        </button>
                        <button
                            title="Close"
                            className="desktop-ui__icon-button is-danger"
                            data-control="close"
                            disabled={isClosing}
                            onClick={() => closeWindow(window.id)}
                            type="button"
                        >
                            <DesktopIconView icon="close" size={15} variant="inline" />
                        </button>
                    </div>
                </header>

                <div className="desktop-ui__window-body flex-1 min-h-0 overflow-auto overscroll-contain [-webkit-overflow-scrolling:touch]">
                    <AppComponent windowId={window.id} data={window.data} />
                </div>

                {window.resizable && !window.isMaximized && (
                    <>
                        <div
                            className="desktop-ui__resize-handle desktop-ui__resize-handle--e"
                            onPointerDown={(event) => startResize(event, "e")}
                            onPointerMove={moveResize}
                            onPointerUp={stopResize}
                        />
                        <div
                            className="desktop-ui__resize-handle desktop-ui__resize-handle--w"
                            onPointerDown={(event) => startResize(event, "w")}
                            onPointerMove={moveResize}
                            onPointerUp={stopResize}
                        />
                        <div
                            className="desktop-ui__resize-handle desktop-ui__resize-handle--s"
                            onPointerDown={(event) => startResize(event, "s")}
                            onPointerMove={moveResize}
                            onPointerUp={stopResize}
                        />
                        <div
                            className="desktop-ui__resize-handle desktop-ui__resize-handle--se"
                            onPointerDown={(event) => startResize(event, "se")}
                            onPointerMove={moveResize}
                            onPointerUp={stopResize}
                        >
                            <DesktopIconView icon="resize" size={12} variant="inline" />
                        </div>
                        <div
                            className="desktop-ui__resize-handle desktop-ui__resize-handle--sw"
                            onPointerDown={(event) => startResize(event, "sw")}
                            onPointerMove={moveResize}
                            onPointerUp={stopResize}
                        />
                    </>
                )}
            </section>
            {contextMenu && (
                <DesktopContextMenu
                    x={contextMenu.x}
                    y={contextMenu.y}
                    target={{ type: "window", window }}
                    onClose={() => setContextMenu(undefined)}
                    onResetIcons={() => undefined}
                />
            )}
        </>
    )
}
