import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    type Dispatch,
    type KeyboardEvent as ReactKeyboardEvent,
    type SetStateAction,
} from "react"
import { DesktopIconView } from "./DesktopIconView"
import type { DesktopMenu, DesktopMenuItem } from "../menuTypes"
import { getOverflowOffset } from "../utils"

interface MenuBarProps {
    menus: DesktopMenu[]
    className?: string
}

interface MenuItemsProps {
    items: DesktopMenuItem[]
    level?: number
    onClose?: () => void
    ariaLabel?: string
}

interface MenuListProps extends MenuItemsProps {
    parentPath: number[]
    openPath: number[]
    setOpenPath: Dispatch<SetStateAction<number[]>>
    autoFocus?: boolean
    onNavigateRoot?: (direction: "next" | "previous") => void
}

function isSelectable(item: DesktopMenuItem): item is Exclude<DesktopMenuItem, { type: "separator" }> {
    return item.type !== "separator" && !item.disabled
}

function itemId(item: DesktopMenuItem, index: number) {
    return item.id || ("label" in item ? `${item.label}-${index}` : `separator-${index}`)
}

function pathEquals(left: number[], right: number[]) {
    return left.length === right.length && left.every((value, index) => value === right[index])
}

function pathStartsWith(path: number[], prefix: number[]) {
    return prefix.length > 0 && prefix.every((value, index) => path[index] === value)
}

function firstSelectableIndex(items: DesktopMenuItem[]) {
    return items.findIndex(isSelectable)
}

function nextSelectableIndex(items: DesktopMenuItem[], currentIndex: number, direction: 1 | -1) {
    const enabled = items.map((item, index) => (isSelectable(item) ? index : -1)).filter((index) => index >= 0)
    if (enabled.length === 0) return -1

    const currentEnabledIndex = enabled.indexOf(currentIndex)
    if (currentEnabledIndex < 0) return enabled[0]

    return enabled[(currentEnabledIndex + direction + enabled.length) % enabled.length]
}

function focusFirstMenuItem(node?: HTMLElement | null) {
    node?.querySelector<HTMLButtonElement>(".desktop-ui__menu-item:not(:disabled)")?.focus()
}

function focusParentSubmenuButton(node?: HTMLElement | null) {
    node?.parentElement
        ?.closest(".desktop-ui__menu-submenu")
        ?.querySelector<HTMLButtonElement>(":scope > .desktop-ui__menu-item")
        ?.focus()
}

function MenuList({
    items,
    level = 0,
    parentPath,
    openPath,
    setOpenPath,
    onClose,
    autoFocus,
    ariaLabel,
    onNavigateRoot,
}: MenuListProps) {
    const ref = useRef<HTMLDivElement>(null)
    const itemRefs = useRef<Array<HTMLButtonElement | null>>([])
    const [placement, setPlacement] = useState<{ flipped: boolean; shiftUp: number }>()

    // Submenus open to the right and downwards; measured once on open so they stay on screen.
    useLayoutEffect(() => {
        const rect = ref.current?.getBoundingClientRect()
        if (level === 0 || !rect) return

        const offset = getOverflowOffset(
            { x: rect.left, y: rect.top, width: rect.width, height: rect.height },
            { width: window.innerWidth, height: window.innerHeight }
        )
        setPlacement({ flipped: offset.x > 0, shiftUp: offset.y })
    }, [level])

    const focusItem = useCallback(
        (index: number) => {
            const fallbackIndex = index >= 0 ? index : firstSelectableIndex(items)
            itemRefs.current[fallbackIndex]?.focus()
        },
        [items]
    )

    useEffect(() => {
        if (!autoFocus) return
        const frame = requestAnimationFrame(() => focusItem(firstSelectableIndex(items)))
        return () => cancelAnimationFrame(frame)
    }, [autoFocus, focusItem, items])

    const getFocusedIndex = useCallback(() => {
        return itemRefs.current.findIndex((item) => item === document.activeElement)
    }, [])

    const openSubmenu = useCallback(
        (itemPath: number[], button?: HTMLButtonElement | null, shouldFocus = false) => {
            setOpenPath(itemPath)
            if (shouldFocus) {
                requestAnimationFrame(() => {
                    focusFirstMenuItem(
                        button?.parentElement?.querySelector<HTMLElement>(":scope > .desktop-ui__menu-items")
                    )
                })
            }
        },
        [setOpenPath]
    )

    const selectItem = useCallback(
        (item: DesktopMenuItem) => {
            if (!isSelectable(item)) return
            if (item.type === "submenu") return

            item.onSelect?.()
            onClose?.()
        },
        [onClose]
    )

    const onKeyDown = useCallback(
        (event: ReactKeyboardEvent<HTMLDivElement>) => {
            const focusedIndex = getFocusedIndex()
            const focusedItem = items[focusedIndex]

            if (event.key === "Escape") {
                event.preventDefault()
                onClose?.()
                return
            }

            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault()
                const direction = event.key === "ArrowDown" ? 1 : -1
                focusItem(nextSelectableIndex(items, focusedIndex, direction))
                return
            }

            if (event.key === "Home" || event.key === "End") {
                event.preventDefault()
                const enabled = items
                    .map((item, index) => (isSelectable(item) ? index : -1))
                    .filter((index) => index >= 0)
                focusItem(event.key === "Home" ? enabled[0] : enabled[enabled.length - 1])
                return
            }

            if (event.key === "ArrowRight") {
                if (focusedItem?.type === "submenu" && !focusedItem.disabled) {
                    event.preventDefault()
                    openSubmenu([...parentPath, focusedIndex], itemRefs.current[focusedIndex], true)
                    return
                }

                if (level === 0 && onNavigateRoot) {
                    event.preventDefault()
                    onNavigateRoot("next")
                }
                return
            }

            if (event.key === "ArrowLeft") {
                event.preventDefault()
                if (parentPath.length > 0) {
                    focusParentSubmenuButton(ref.current)
                    setOpenPath(parentPath.slice(0, -1))
                } else {
                    onNavigateRoot?.("previous")
                }
                return
            }

            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault()
                if (focusedItem?.type === "submenu" && !focusedItem.disabled) {
                    openSubmenu([...parentPath, focusedIndex], itemRefs.current[focusedIndex], true)
                    return
                }
                if (focusedItem) selectItem(focusedItem)
            }
        },
        [
            focusItem,
            getFocusedIndex,
            items,
            level,
            onClose,
            onNavigateRoot,
            openSubmenu,
            parentPath,
            selectItem,
            setOpenPath,
        ]
    )

    return (
        <div
            aria-label={ariaLabel}
            className={
                placement?.flipped ? "desktop-ui__menu-items is-open is-flipped" : "desktop-ui__menu-items is-open"
            }
            data-level={level}
            onKeyDown={onKeyDown}
            ref={ref}
            role="menu"
            style={placement?.shiftUp ? { transform: `translateY(-${placement.shiftUp}px)` } : undefined}
        >
            {items.map((item, index) => {
                if (item.type === "separator") {
                    return <div className="desktop-ui__menu-separator" key={itemId(item, index)} role="separator" />
                }

                const itemPath = [...parentPath, index]
                const isSubmenu = item.type === "submenu"
                const isOpen = isSubmenu && pathStartsWith(openPath, itemPath)
                const isActive = isOpen || pathEquals(openPath, itemPath)
                const className = [
                    "desktop-ui__menu-item",
                    isActive ? "is-active" : "",
                    item.variant === "danger" ? "is-danger" : "",
                    item.checked ? "is-checked" : "",
                ]
                    .filter(Boolean)
                    .join(" ")

                const button = (
                    <button
                        aria-expanded={isSubmenu ? isOpen : undefined}
                        aria-haspopup={isSubmenu ? "menu" : undefined}
                        className={className}
                        disabled={item.disabled}
                        key={itemId(item, index)}
                        onClick={() => {
                            if (isSubmenu) {
                                openSubmenu(itemPath, itemRefs.current[index], false)
                                return
                            }
                            selectItem(item)
                        }}
                        onFocus={() => setOpenPath(itemPath)}
                        onPointerEnter={() => setOpenPath(itemPath)}
                        ref={(node) => {
                            itemRefs.current[index] = node
                        }}
                        role="menuitem"
                        type="button"
                    >
                        <span className="desktop-ui__menu-icon">
                            <DesktopIconView icon={item.icon} size={14} variant="inline" />
                        </span>
                        <span className="desktop-ui__menu-label">{item.label}</span>
                        <span className="desktop-ui__menu-shortcut">{item.shortcut}</span>
                        <span className="desktop-ui__menu-arrow">{isSubmenu ? ">" : ""}</span>
                    </button>
                )

                if (!isSubmenu) return button

                return (
                    <div
                        className={isOpen ? "desktop-ui__menu-submenu is-open" : "desktop-ui__menu-submenu"}
                        key={itemId(item, index)}
                    >
                        {button}
                        {isOpen && (
                            <MenuList
                                items={item.items}
                                level={level + 1}
                                parentPath={itemPath}
                                openPath={openPath}
                                setOpenPath={setOpenPath}
                                onClose={onClose}
                            />
                        )}
                    </div>
                )
            })}
        </div>
    )
}

export function MenuItems({ items, level = 0, onClose, ariaLabel }: MenuItemsProps) {
    const [openPath, setOpenPath] = useState<number[]>([])

    return (
        <MenuList
            ariaLabel={ariaLabel}
            autoFocus
            items={items}
            level={level}
            parentPath={[]}
            openPath={openPath}
            setOpenPath={setOpenPath}
            onClose={onClose}
        />
    )
}

export function MenuBar({ menus, className = "" }: MenuBarProps) {
    const [openRootIndex, setOpenRootIndex] = useState<number | null>(null)
    const [openPath, setOpenPath] = useState<number[]>([])
    const navRef = useRef<HTMLElement>(null)
    const rootRefs = useRef<Array<HTMLDivElement | null>>([])
    const rootButtonRefs = useRef<Array<HTMLButtonElement | null>>([])

    const closeMenu = useCallback(() => {
        setOpenRootIndex(null)
        setOpenPath([])
    }, [])

    const focusRootButton = useCallback((index: number) => {
        requestAnimationFrame(() => rootButtonRefs.current[index]?.focus())
    }, [])

    const focusRootMenu = useCallback((index: number) => {
        requestAnimationFrame(() => {
            focusFirstMenuItem(rootRefs.current[index]?.querySelector<HTMLElement>(":scope > .desktop-ui__menu-items"))
        })
    }, [])

    const moveRoot = useCallback(
        (currentIndex: number, direction: "next" | "previous", focusMenu = true) => {
            const offset = direction === "next" ? 1 : -1
            const nextIndex = (currentIndex + offset + menus.length) % menus.length
            setOpenRootIndex(nextIndex)
            setOpenPath([])

            if (focusMenu) {
                focusRootMenu(nextIndex)
            } else {
                focusRootButton(nextIndex)
            }
        },
        [focusRootButton, focusRootMenu, menus.length]
    )

    useEffect(() => {
        const onPointerDown = (event: PointerEvent) => {
            if (!navRef.current?.contains(event.target as Node)) closeMenu()
        }

        document.addEventListener("pointerdown", onPointerDown)
        return () => document.removeEventListener("pointerdown", onPointerDown)
    }, [closeMenu])

    return (
        <nav
            className={`desktop-ui__menubar flex items-center gap-px ${className}`}
            aria-label="Desktop menu"
            ref={navRef}
        >
            {menus.map((menu, index) => {
                const isOpen = openRootIndex === index

                return (
                    <div
                        className={isOpen ? "desktop-ui__menu-root is-open" : "desktop-ui__menu-root"}
                        key={menu.label}
                        onPointerEnter={() => {
                            if (openRootIndex !== null && openRootIndex !== index) {
                                setOpenRootIndex(index)
                                setOpenPath([])
                            }
                        }}
                        ref={(node) => {
                            rootRefs.current[index] = node
                        }}
                    >
                        <button
                            aria-expanded={isOpen}
                            aria-haspopup="menu"
                            className={isOpen ? "desktop-ui__menu-trigger is-active" : "desktop-ui__menu-trigger"}
                            onClick={() => {
                                if (isOpen) {
                                    closeMenu()
                                    return
                                }
                                setOpenRootIndex(index)
                                setOpenPath([])
                                focusRootMenu(index)
                            }}
                            onKeyDown={(event) => {
                                if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
                                    event.preventDefault()
                                    setOpenRootIndex(index)
                                    setOpenPath([])
                                    focusRootMenu(index)
                                }

                                if (event.key === "ArrowRight") {
                                    event.preventDefault()
                                    moveRoot(index, "next", false)
                                }

                                if (event.key === "ArrowLeft") {
                                    event.preventDefault()
                                    moveRoot(index, "previous", false)
                                }

                                if (event.key === "Escape") {
                                    event.preventDefault()
                                    closeMenu()
                                }
                            }}
                            ref={(node) => {
                                rootButtonRefs.current[index] = node
                            }}
                            type="button"
                        >
                            {menu.label}
                        </button>
                        {isOpen && (
                            <MenuList
                                autoFocus
                                items={menu.items}
                                parentPath={[]}
                                openPath={openPath}
                                setOpenPath={setOpenPath}
                                onClose={closeMenu}
                                onNavigateRoot={(direction) => moveRoot(index, direction)}
                            />
                        )}
                    </div>
                )
            })}
        </nav>
    )
}
