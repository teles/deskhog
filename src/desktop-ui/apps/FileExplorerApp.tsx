import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type KeyboardEvent as ReactKeyboardEvent,
    type MouseEvent as ReactMouseEvent,
    type PointerEvent as ReactPointerEvent,
    type CSSProperties,
} from "react"
import {
    FcAudioFile,
    FcCancel,
    FcCheckmark,
    FcFile,
    FcFolder,
    FcGlobe,
    FcImageFile,
    FcNext,
    FcOpenedFolder,
    FcSearch,
    FcVideoFile,
} from "react-icons/fc"
import { DesktopContextMenu } from "../components/DesktopContextMenu"
import { useDesktop } from "../DesktopContext"
import { getFileSelectionRange, mergeFileSelection, toggleFileSelection } from "../fileSelection"
import {
    findFile,
    findParentFolder,
    getFilePath,
    getFolderChildren,
    searchFiles,
    sortFiles,
    walkFolders,
} from "../fileTree"
import type { DesktopMenuItem } from "../menuTypes"
import type { DesktopAppProps, DesktopContextMenuTarget, DesktopFile, DesktopPoint } from "../types"

interface FileExplorerData {
    folderId?: string
    selectedFileIds?: string[]
    query?: string
}

interface PersistedExplorerState {
    folderId?: string
    selectedFileIds?: string[]
    query?: string
}

interface ExplorerContextMenuState {
    x: number
    y: number
    target: DesktopContextMenuTarget
}

interface MarqueeState {
    start: DesktopPoint
    current: DesktopPoint
}

interface MarqueeSession {
    pointerId: number
    startClient: DesktopPoint
    startLocal: DesktopPoint
    baseSelection: string[]
    additive: boolean
    moved: boolean
}

function FileIcon({ file }: { file: DesktopFile }) {
    if (file.icon) return <>{file.icon}</>

    if (file.kind === "folder") return <FcFolder size={22} />
    if (file.kind === "image") return <FcImageFile size={22} />
    if (file.kind === "audio") return <FcAudioFile size={22} />
    if (file.kind === "video") return <FcVideoFile size={22} />
    if (file.kind === "url") return <FcGlobe size={22} />
    return <FcFile size={22} />
}

function getExplorerStorageKey(storageKey: string) {
    return `${storageKey}:file-explorer`
}

function readPersistedExplorerState(storageKey: string): PersistedExplorerState {
    if (typeof localStorage === "undefined") return {}

    try {
        const saved = localStorage.getItem(getExplorerStorageKey(storageKey))
        return saved ? JSON.parse(saved) : {}
    } catch {
        return {}
    }
}

function getLocalPoint(event: ReactPointerEvent<HTMLElement>, node: HTMLElement): DesktopPoint {
    const bounds = node.getBoundingClientRect()
    return {
        x: event.clientX - bounds.left + node.scrollLeft,
        y: event.clientY - bounds.top + node.scrollTop,
    }
}

function getClientSelectionRect(start: DesktopPoint, current: DesktopPoint) {
    return {
        left: Math.min(start.x, current.x),
        right: Math.max(start.x, current.x),
        top: Math.min(start.y, current.y),
        bottom: Math.max(start.y, current.y),
    }
}

function intersects(left: ReturnType<typeof getClientSelectionRect>, right: DOMRect) {
    return left.left <= right.right && left.right >= right.left && left.top <= right.bottom && left.bottom >= right.top
}

function getMarqueeStyle(marquee: MarqueeState): CSSProperties {
    const left = Math.min(marquee.start.x, marquee.current.x)
    const top = Math.min(marquee.start.y, marquee.current.y)
    const width = Math.abs(marquee.start.x - marquee.current.x)
    const height = Math.abs(marquee.start.y - marquee.current.y)

    return { left, top, width, height }
}

export function FileExplorerApp({ windowId, data }: DesktopAppProps<FileExplorerData>) {
    const { files, openFile, setWindowData, setWindowTitle, settings, workspaceRef } = useDesktop()
    const persistedState = useMemo(() => readPersistedExplorerState(settings.storageKey), [settings.storageKey])
    const [currentFolderId, setCurrentFolderId] = useState(data?.folderId ?? persistedState.folderId)
    const [selectedFileIds, setSelectedFileIds] = useState<string[]>(
        data?.selectedFileIds ?? persistedState.selectedFileIds ?? []
    )
    const [anchorFileId, setAnchorFileId] = useState<string | undefined>(
        data?.selectedFileIds?.[0] ?? persistedState.selectedFileIds?.[0]
    )
    const [query, setQuery] = useState(data?.query ?? persistedState.query ?? "")
    const [contextMenu, setContextMenu] = useState<ExplorerContextMenuState>()
    const [marquee, setMarquee] = useState<MarqueeState>()
    const gridRef = useRef<HTMLDivElement>(null)
    const marqueeSessionRef = useRef<MarqueeSession>()

    const currentFolder = currentFolderId ? findFile(files, currentFolderId) : undefined
    const children = useMemo(() => sortFiles(getFolderChildren(files, currentFolderId)), [currentFolderId, files])
    const folders = useMemo(() => walkFolders(files), [files])
    const path = useMemo(() => (currentFolderId ? getFilePath(files, currentFolderId) : []), [currentFolderId, files])
    const visibleFiles = useMemo(() => {
        return query.trim() ? sortFiles(searchFiles(files, query)) : children
    }, [children, files, query])
    const selectedFileIdSet = useMemo(() => new Set(selectedFileIds), [selectedFileIds])
    const selectedVisibleFiles = useMemo(
        () => visibleFiles.filter((file) => selectedFileIdSet.has(file.id)),
        [selectedFileIdSet, visibleFiles]
    )

    useEffect(() => {
        setWindowTitle(windowId, currentFolder?.name || "Files")
        setWindowData(windowId, { folderId: currentFolderId, query, selectedFileIds })
    }, [currentFolder?.name, currentFolderId, query, selectedFileIds, setWindowData, setWindowTitle, windowId])

    useEffect(() => {
        try {
            localStorage.setItem(
                getExplorerStorageKey(settings.storageKey),
                JSON.stringify({ folderId: currentFolderId, query, selectedFileIds })
            )
        } catch {
            // Persistence is a convenience; private browsing or disabled storage
            // should not break the file explorer.
        }
    }, [currentFolderId, query, selectedFileIds, settings.storageKey])

    useEffect(() => {
        const visibleIds = new Set(visibleFiles.map((file) => file.id))
        setSelectedFileIds((ids) => ids.filter((id) => visibleIds.has(id)))
    }, [visibleFiles])

    const navigateToFolder = useCallback((folderId?: string) => {
        setCurrentFolderId(folderId)
        setQuery("")
        setSelectedFileIds([])
        setAnchorFileId(undefined)
        setContextMenu(undefined)
    }, [])

    const activateFile = useCallback(
        (file: DesktopFile) => {
            if (file.kind === "folder") {
                navigateToFolder(file.id)
                return
            }

            openFile(file.id)
        },
        [navigateToFolder, openFile]
    )

    const activateFiles = useCallback(
        (targetFiles: DesktopFile[]) => {
            targetFiles.forEach((file) => activateFile(file))
        },
        [activateFile]
    )

    const focusFile = useCallback((fileId: string) => {
        const card = Array.from(gridRef.current?.querySelectorAll<HTMLButtonElement>("[data-file-id]") || []).find(
            (node) => node.dataset.fileId === fileId
        )
        card?.focus()
    }, [])

    const selectRangeTo = useCallback(
        (fileId: string) => {
            const range = getFileSelectionRange(visibleFiles, anchorFileId, fileId)
            setSelectedFileIds(range)
            setAnchorFileId((current) => current || fileId)
        },
        [anchorFileId, visibleFiles]
    )

    const selectFile = useCallback(
        (file: DesktopFile, event: ReactMouseEvent<HTMLButtonElement>) => {
            setContextMenu(undefined)

            if (event.shiftKey) {
                selectRangeTo(file.id)
                return
            }

            if (event.metaKey || event.ctrlKey) {
                setSelectedFileIds((ids) => toggleFileSelection(ids, file.id))
                setAnchorFileId(file.id)
                return
            }

            setSelectedFileIds([file.id])
            setAnchorFileId(file.id)

            const isTouch = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches
            if (settings.openOnSingleClick || isTouch) {
                activateFile(file)
            }
        },
        [activateFile, selectRangeTo, settings.openOnSingleClick]
    )

    const moveSelection = useCallback(
        (_currentIndex: number, nextIndex: number, extend: boolean) => {
            const nextFile = visibleFiles[nextIndex]
            if (!nextFile) return

            if (extend) {
                selectRangeTo(nextFile.id)
            } else {
                setSelectedFileIds([nextFile.id])
                setAnchorFileId(nextFile.id)
            }

            focusFile(nextFile.id)
        },
        [focusFile, selectRangeTo, visibleFiles]
    )

    const onFileKeyDown = useCallback(
        (event: ReactKeyboardEvent<HTMLButtonElement>, file: DesktopFile, index: number) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a") {
                event.preventDefault()
                setSelectedFileIds(visibleFiles.map((visibleFile) => visibleFile.id))
                setAnchorFileId(visibleFiles[0]?.id)
                return
            }

            if (event.key === "Escape") {
                event.preventDefault()
                setSelectedFileIds([])
                setAnchorFileId(undefined)
                return
            }

            if (event.key === "Enter") {
                event.preventDefault()
                activateFiles(
                    selectedFileIdSet.has(file.id) && selectedVisibleFiles.length > 0 ? selectedVisibleFiles : [file]
                )
                return
            }

            if (event.key === " ") {
                event.preventDefault()
                setSelectedFileIds((ids) => toggleFileSelection(ids, file.id))
                setAnchorFileId(file.id)
                return
            }

            const nextIndexByKey: Record<string, number> = {
                ArrowRight: Math.min(visibleFiles.length - 1, index + 1),
                ArrowDown: Math.min(visibleFiles.length - 1, index + 1),
                ArrowLeft: Math.max(0, index - 1),
                ArrowUp: Math.max(0, index - 1),
                Home: 0,
                End: visibleFiles.length - 1,
            }

            if (event.key in nextIndexByKey) {
                event.preventDefault()
                moveSelection(index, nextIndexByKey[event.key], event.shiftKey)
            }
        },
        [activateFiles, moveSelection, selectedFileIdSet, selectedVisibleFiles, visibleFiles]
    )

    const workspacePoint = useCallback(
        (clientX: number, clientY: number): DesktopPoint => {
            const bounds = workspaceRef.current?.getBoundingClientRect()
            return {
                x: clientX - (bounds?.left || 0),
                y: clientY - (bounds?.top || 0),
            }
        },
        [workspaceRef]
    )

    const openFileContextMenu = useCallback(
        (event: ReactMouseEvent<HTMLButtonElement>, file: DesktopFile) => {
            event.preventDefault()
            event.stopPropagation()

            const selectedFiles =
                selectedFileIdSet.has(file.id) && selectedVisibleFiles.length > 0 ? selectedVisibleFiles : [file]
            if (!selectedFileIdSet.has(file.id)) {
                setSelectedFileIds([file.id])
                setAnchorFileId(file.id)
            }

            const point = workspacePoint(event.clientX, event.clientY)
            setContextMenu({
                x: point.x,
                y: point.y,
                target: { type: "file", file, selectedFiles, folder: currentFolder, point },
            })
        },
        [currentFolder, selectedFileIdSet, selectedVisibleFiles, workspacePoint]
    )

    const openFolderContextMenu = useCallback(
        (event: ReactMouseEvent<HTMLDivElement>) => {
            if ((event.target as HTMLElement).closest(".desktop-ui__file-card")) return

            event.preventDefault()
            const point = workspacePoint(event.clientX, event.clientY)
            setContextMenu({
                x: point.x,
                y: point.y,
                target: { type: "folder", folder: currentFolder, children, point },
            })
        },
        [children, currentFolder, workspacePoint]
    )

    const selectFilesFromMarquee = useCallback((session: MarqueeSession, currentClient: DesktopPoint) => {
        const selectionRect = getClientSelectionRect(session.startClient, currentClient)
        const fileIds = Array.from(gridRef.current?.querySelectorAll<HTMLButtonElement>("[data-file-id]") || [])
            .filter((node) => intersects(selectionRect, node.getBoundingClientRect()))
            .map((node) => node.dataset.fileId)
            .filter((id): id is string => Boolean(id))

        setSelectedFileIds(session.additive ? mergeFileSelection(session.baseSelection, fileIds) : fileIds)
        setAnchorFileId(fileIds[0] || session.baseSelection[0])
    }, [])

    const onGridPointerDown = useCallback(
        (event: ReactPointerEvent<HTMLDivElement>) => {
            if (event.button !== 0 || (event.target as HTMLElement).closest(".desktop-ui__file-card")) return

            event.currentTarget.setPointerCapture(event.pointerId)
            const startLocal = getLocalPoint(event, event.currentTarget)
            marqueeSessionRef.current = {
                pointerId: event.pointerId,
                startClient: { x: event.clientX, y: event.clientY },
                startLocal,
                baseSelection: selectedFileIds,
                additive: event.metaKey || event.ctrlKey,
                moved: false,
            }
            setContextMenu(undefined)

            if (!event.metaKey && !event.ctrlKey) {
                setSelectedFileIds([])
                setAnchorFileId(undefined)
            }
        },
        [selectedFileIds]
    )

    const onGridPointerMove = useCallback(
        (event: ReactPointerEvent<HTMLDivElement>) => {
            const session = marqueeSessionRef.current
            if (!session || session.pointerId !== event.pointerId) return

            const currentClient = { x: event.clientX, y: event.clientY }
            const deltaX = Math.abs(currentClient.x - session.startClient.x)
            const deltaY = Math.abs(currentClient.y - session.startClient.y)
            if (!session.moved && deltaX < 4 && deltaY < 4) return

            session.moved = true
            const currentLocal = getLocalPoint(event, event.currentTarget)
            setMarquee({ start: session.startLocal, current: currentLocal })
            selectFilesFromMarquee(session, currentClient)
        },
        [selectFilesFromMarquee]
    )

    const onGridPointerUp = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
        const session = marqueeSessionRef.current
        if (!session || session.pointerId !== event.pointerId) return

        event.currentTarget.releasePointerCapture(event.pointerId)
        marqueeSessionRef.current = undefined
        setMarquee(undefined)
    }, [])

    const contextMenuItems = useMemo<DesktopMenuItem[]>(() => {
        const items: DesktopMenuItem[] = [
            {
                label: "Select all",
                icon: <FcCheckmark size={14} />,
                disabled: visibleFiles.length === 0,
                shortcut: "⌘A",
                onSelect: () => {
                    setSelectedFileIds(visibleFiles.map((file) => file.id))
                    setAnchorFileId(visibleFiles[0]?.id)
                    setContextMenu(undefined)
                },
            },
            {
                label: "Clear selection",
                icon: <FcCancel size={14} />,
                disabled: selectedFileIds.length === 0,
                onSelect: () => {
                    setSelectedFileIds([])
                    setAnchorFileId(undefined)
                    setContextMenu(undefined)
                },
            },
        ]

        if (contextMenu?.target.type === "file" && query.trim()) {
            const targetFile = contextMenu.target.file
            const parentFolder = findParentFolder(files, targetFile.id)
            items.unshift({
                label: "Show in folder",
                icon: <FcOpenedFolder size={14} />,
                onSelect: () => {
                    navigateToFolder(parentFolder?.id)
                    setSelectedFileIds([targetFile.id])
                    setAnchorFileId(targetFile.id)
                    setContextMenu(undefined)
                },
            })
        }

        return items
    }, [contextMenu, currentFolderId, files, navigateToFolder, query, selectedFileIds.length, visibleFiles])

    return (
        <div className="desktop-ui__explorer relative h-full grid bg-desk-panel-strong">
            <aside
                className="desktop-ui__explorer-sidebar flex flex-col gap-[3px] p-2 border-r border-desk-border bg-desk-panel overflow-auto"
                aria-label="Folders"
            >
                <button
                    className={!currentFolderId ? "is-active" : ""}
                    onClick={() => navigateToFolder(undefined)}
                    type="button"
                >
                    <FcFolder size={16} />
                    Desktop
                </button>
                {folders.map((folder) => (
                    <button
                        className={currentFolderId === folder.id ? "is-active" : ""}
                        key={folder.id}
                        onClick={() => navigateToFolder(folder.id)}
                        type="button"
                    >
                        <FcFolder size={16} />
                        {folder.name}
                    </button>
                ))}
            </aside>

            <section className="desktop-ui__explorer-main min-w-0 min-h-0 flex flex-col">
                <nav
                    className="desktop-ui__breadcrumb min-h-[38px] flex items-center gap-0.5 px-2.5 py-1.5 border-b border-desk-border overflow-x-auto overflow-y-hidden"
                    aria-label="Current folder"
                >
                    <button type="button" onClick={() => navigateToFolder(undefined)}>
                        Desktop
                    </button>
                    {path.map((folder) => (
                        <span key={folder.id} className="desktop-ui__breadcrumb-part">
                            <FcNext size={14} />
                            <button type="button" onClick={() => navigateToFolder(folder.id)}>
                                {folder.name}
                            </button>
                        </span>
                    ))}
                </nav>

                <label className="desktop-ui__field desktop-ui__explorer-search min-h-[38px] flex items-center gap-[7px] mx-2.5 mt-2 px-[9px] border border-desk-border rounded-md bg-desk-bg-soft text-desk-muted focus-within:border-desk-accent focus-within:bg-desk-panel-strong">
                    <FcSearch size={15} />
                    <input
                        aria-label="Search files"
                        className="min-w-0 w-full border-0 outline-none bg-transparent text-desk-text text-[13px] placeholder:text-desk-muted"
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search"
                        value={query}
                    />
                </label>

                <div
                    className="desktop-ui__file-grid relative flex-1 min-h-0 overflow-auto p-3 grid content-start gap-2.5"
                    onContextMenu={openFolderContextMenu}
                    onPointerDown={onGridPointerDown}
                    onPointerMove={onGridPointerMove}
                    onPointerUp={onGridPointerUp}
                    ref={gridRef}
                    role="listbox"
                    aria-label="Files"
                    aria-multiselectable
                >
                    {visibleFiles.map((file, index) => {
                        const isSelected = selectedFileIdSet.has(file.id)

                        return (
                            <button
                                aria-label={`${file.name}, ${file.kind}`}
                                aria-selected={isSelected}
                                data-file-id={file.id}
                                role="option"
                                className={`desktop-ui__file-card min-h-[118px] border border-desk-border rounded-desk bg-desk-bg-soft text-inherit flex flex-col items-center justify-center gap-[7px] p-2.5 cursor-pointer${isSelected ? " is-selected" : ""}`}
                                key={file.id}
                                onClick={(event) => selectFile(file, event)}
                                onContextMenu={(event) => openFileContextMenu(event, file)}
                                onDoubleClick={() => activateFile(file)}
                                onKeyDown={(event) => onFileKeyDown(event, file, index)}
                                type="button"
                            >
                                <span className="desktop-ui__file-card-icon text-desk-accent">
                                    <FileIcon file={file} />
                                </span>
                                <span className="desktop-ui__file-card-name max-w-full font-[650] text-[13px] text-center [overflow-wrap:anywhere]">
                                    {file.name}
                                </span>
                                <span className="desktop-ui__file-card-kind text-desk-muted text-[12px] capitalize">
                                    {file.kind === "folder" ? "Folder" : file.kind}
                                </span>
                            </button>
                        )
                    })}

                    {visibleFiles.length === 0 && (
                        <div className="desktop-ui__empty-state min-h-full grid place-content-center justify-items-center gap-2 text-desk-muted text-center p-6">
                            <FcFile size={28} />
                            <p>{query.trim() ? "No files found." : "This folder is empty."}</p>
                        </div>
                    )}

                    {marquee && <div className="desktop-ui__selection-marquee" style={getMarqueeStyle(marquee)} />}
                </div>

                <footer className="desktop-ui__explorer-status min-h-[30px] flex items-center gap-3 px-3 border-t border-desk-border text-desk-muted text-[12px]">
                    <span>
                        {visibleFiles.length} {visibleFiles.length === 1 ? "item" : "items"}
                    </span>
                    {selectedVisibleFiles.length > 0 && (
                        <span>
                            {selectedVisibleFiles.length} {selectedVisibleFiles.length === 1 ? "selected" : "selected"}
                        </span>
                    )}
                </footer>
            </section>

            {contextMenu && (
                <DesktopContextMenu
                    x={contextMenu.x}
                    y={contextMenu.y}
                    target={contextMenu.target}
                    items={contextMenuItems}
                    onClose={() => setContextMenu(undefined)}
                    portalToWorkspace
                />
            )}
        </div>
    )
}
