import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react"
import { useDesktop } from "../DesktopContext"
import { findFile, getFileExtension } from "../fileTree"
import { resolveFileViewer } from "../fileViewers"
import type { DesktopAppProps, DesktopFile } from "../types"
import { DesktopIconView } from "../components/DesktopIconView"

interface FileViewerData {
    fileId?: string
}

type OfflineObstacleKind = "stump" | "tree"
type OfflineJumpStage = 0 | 1 | 2

function renderInlineMarkdown(text: string): React.ReactNode[] {
    // Splitting on a capture group puts the `code` spans at the odd indexes.
    return text.split(/`([^`]+)`/g).map((part, index) => (index % 2 === 1 ? <code key={index}>{part}</code> : part))
}

function MarkdownPreview({ content }: { content: string }) {
    const lines = content.split("\n")
    const elements: React.ReactNode[] = []
    let listItems: string[] = []
    let paragraphLines: string[] = []

    const flushList = () => {
        if (listItems.length === 0) return
        elements.push(
            <ul key={`list-${elements.length}`}>
                {listItems.map((item, index) => (
                    <li key={`${item}-${index}`}>{renderInlineMarkdown(item)}</li>
                ))}
            </ul>
        )
        listItems = []
    }

    const flushParagraph = () => {
        if (paragraphLines.length === 0) return
        elements.push(<p key={`p-${elements.length}`}>{renderInlineMarkdown(paragraphLines.join(" "))}</p>)
        paragraphLines = []
    }

    lines.forEach((line, index) => {
        if (line.startsWith("- ")) {
            flushParagraph()
            listItems.push(line.slice(2))
            return
        }

        flushList()

        const heading = /^(#{1,3}) (.*)$/.exec(line)
        if (heading) {
            flushParagraph()
            const Heading = `h${heading[1].length}` as "h1" | "h2" | "h3"
            elements.push(<Heading key={index}>{renderInlineMarkdown(heading[2])}</Heading>)
        } else if (line.trim() === "") {
            flushParagraph()
        } else {
            paragraphLines.push(line.trim())
        }
    })

    flushList()
    flushParagraph()

    return (
        <article className="desktop-ui__markdown max-w-[780px] m-0 p-6 leading-[1.58] select-text">{elements}</article>
    )
}

function UnsupportedFile({ file }: { file: DesktopFile }) {
    return (
        <div className="desktop-ui__empty-state min-h-full grid place-content-center justify-items-center gap-2 text-desk-muted text-center p-6">
            <DesktopIconView icon="alert" size={30} variant="inline" />
            <p>No viewer is registered for {getFileExtension(file)} files.</p>
        </div>
    )
}

function OfflineLinkRunner({ file }: { file: DesktopFile }) {
    const [state, setState] = useState<"idle" | "running" | "crashed">("idle")
    const [jumpStage, setJumpStage] = useState<OfflineJumpStage>(0)
    const [obstacleKind, setObstacleKind] = useState<OfflineObstacleKind>("stump")
    const [score, setScore] = useState(0)
    const [bestScore, setBestScore] = useState(0)
    const runnerRef = useRef<HTMLSpanElement>(null)
    const obstacleRef = useRef<HTMLSpanElement>(null)
    const jumpTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const scoreRef = useRef(score)

    useEffect(() => {
        scoreRef.current = score
    }, [score])

    useEffect(() => {
        return () => {
            if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current)
        }
    }, [])

    useEffect(() => {
        if (state !== "running") return

        const timer = window.setInterval(() => {
            setScore((current) => current + 1)
        }, 120)

        return () => window.clearInterval(timer)
    }, [state])

    useEffect(() => {
        if (state !== "running") return

        const timer = window.setInterval(() => {
            setObstacleKind((current) => (current === "tree" ? "stump" : "tree"))
        }, 2650)

        return () => window.clearInterval(timer)
    }, [state])

    useEffect(() => {
        if (state !== "running") return

        const timer = window.setInterval(() => {
            const runner = runnerRef.current?.getBoundingClientRect()
            const obstacle = obstacleRef.current?.getBoundingClientRect()
            if (!runner || !obstacle) return

            const hasCollision =
                runner.left + 8 < obstacle.right - 3 &&
                runner.right - 8 > obstacle.left + 3 &&
                runner.top + 6 < obstacle.bottom &&
                runner.bottom - 3 > obstacle.top + 4

            if (!hasCollision) return

            setState("crashed")
            setJumpStage(0)
            setBestScore((current) => Math.max(current, scoreRef.current))
        }, 36)

        return () => window.clearInterval(timer)
    }, [state])

    const jump = useCallback(() => {
        if (state === "crashed") {
            setScore(0)
            scoreRef.current = 0
            setObstacleKind("stump")
            setState("running")
        } else if (state === "idle") {
            setObstacleKind("stump")
            setState("running")
        }

        if (jumpStage === 2) return

        setJumpStage(jumpStage === 0 ? 1 : 2)
        if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current)
        jumpTimerRef.current = setTimeout(() => setJumpStage(0), jumpStage === 0 ? 680 : 780)
    }, [jumpStage, state])

    const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        if (![" ", "Enter", "ArrowUp"].includes(event.key)) return
        event.preventDefault()
        jump()
    }

    return (
        <div className="desktop-ui__offline-viewer">
            <div className="desktop-ui__offline-panel">
                <div className="desktop-ui__offline-copy">
                    <span>Wi-Fi is off</span>
                    <h2>Unable to open {file.name}</h2>
                    <p>Turn Wi-Fi back on in the taskbar, or pass the time here.</p>
                </div>

                <button
                    className="desktop-ui__offline-game"
                    type="button"
                    onClick={jump}
                    onKeyDown={onKeyDown}
                    aria-label="Offline runner game. Press Space, Enter, or Arrow Up to flap."
                >
                    <span className="desktop-ui__offline-score">
                        <strong>{score.toString().padStart(4, "0")}</strong>
                        <small>BEST {bestScore.toString().padStart(4, "0")}</small>
                    </span>
                    <span className="desktop-ui__offline-skyline" aria-hidden="true" />
                    <span className="desktop-ui__offline-track" aria-hidden="true">
                        <span
                            className={[
                                "desktop-ui__offline-runner",
                                jumpStage === 1 ? "is-jumping" : "",
                                jumpStage === 2 ? "is-double-jumping" : "",
                                state === "crashed" ? "is-crashed" : "",
                            ]
                                .filter(Boolean)
                                .join(" ")}
                            ref={runnerRef}
                        />
                        <span
                            className={[
                                "desktop-ui__offline-obstacle",
                                `desktop-ui__offline-obstacle--${obstacleKind}`,
                                state === "running" ? "is-running" : "",
                            ]
                                .filter(Boolean)
                                .join(" ")}
                            ref={obstacleRef}
                        />
                    </span>
                    <span className="desktop-ui__offline-help">
                        {state === "crashed"
                            ? "Connection failed. Tap to retry."
                            : "Tap once to flap. Tap again in the air for trees."}
                    </span>
                </button>
            </div>
        </div>
    )
}

export function FileViewerApp({ windowId, data }: DesktopAppProps<FileViewerData>) {
    const { files, fileViewerRegistry, fileViewers, setWindowTitle, wifiEnabled } = useDesktop()
    const file = data?.fileId ? findFile(files, data.fileId) : undefined
    const CustomViewer = file ? resolveFileViewer(file, fileViewers, fileViewerRegistry) : undefined

    useEffect(() => {
        if (file) setWindowTitle(windowId, file.name)
    }, [file, setWindowTitle, windowId])

    if (!file) {
        return (
            <div className="desktop-ui__empty-state min-h-full grid place-content-center justify-items-center gap-2 text-desk-muted text-center p-6">
                <DesktopIconView icon="alert" size={30} variant="inline" />
                <p>File not found.</p>
            </div>
        )
    }

    if (file.kind === "component" && file.component) {
        const Component = file.component
        return <Component file={file} windowId={windowId} />
    }

    if (CustomViewer) {
        return <CustomViewer file={file} windowId={windowId} />
    }

    if (file.kind === "markdown") {
        return <MarkdownPreview content={file.content || ""} />
    }

    if (file.kind === "text") {
        return (
            <pre className="desktop-ui__text-viewer min-h-full m-0 p-6 whitespace-pre-wrap font-mono text-[12.5px] leading-[1.6] bg-desk-panel-strong select-text">
                {file.content || ""}
            </pre>
        )
    }

    if (file.kind === "image" && file.url) {
        return (
            <div className="desktop-ui__media-viewer">
                <img src={file.url} alt={file.name} />
            </div>
        )
    }

    if (file.kind === "pdf" && file.url) {
        return (
            <iframe
                className="desktop-ui__iframe-viewer w-full h-full border-0 bg-desk-document"
                src={file.url}
                title={file.name}
            />
        )
    }

    if (file.kind === "video" && file.url) {
        return (
            <div className="desktop-ui__media-viewer">
                <video src={file.url} controls />
            </div>
        )
    }

    if (file.kind === "audio" && file.url) {
        return (
            <div className="desktop-ui__audio-viewer h-full grid place-items-center">
                <audio src={file.url} controls />
            </div>
        )
    }

    if (file.kind === "url" && file.url) {
        if (!wifiEnabled) {
            return <OfflineLinkRunner file={file} />
        }

        return (
            <div className="desktop-ui__url-viewer">
                <a className="desktop-ui__url-open-link" href={file.url} target="_blank" rel="noreferrer">
                    Open in browser <DesktopIconView icon="external" size={14} variant="inline" />
                </a>
                <iframe src={file.url} title={file.name} />
            </div>
        )
    }

    return <UnsupportedFile file={file} />
}
