import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import {
    defineDesktopApp,
    findDesktopWallpaper,
    listDesktopThemes,
    matchDesktopTheme,
    useDesktop,
    type DesktopFile,
    type DesktopThemeDefinition,
    type DesktopWindow,
} from "../../../desktop-ui"

type LineTone = "muted" | "normal" | "success" | "error" | "accent" | "warning"

interface TerminalLine {
    id: number
    tone: LineTone
    node: ReactNode
}

interface ResolvedPath {
    file?: DesktopFile
    path: DesktopFile[]
}

const commands = [
    "apps",
    "cat",
    "cd",
    "clear",
    "close",
    "date",
    "echo",
    "focus",
    "help",
    "history",
    "inspect",
    "launch",
    "ls",
    "mode",
    "open",
    "pwd",
    "theme",
    "tree",
    "wallpaper",
    "whoami",
    "windows",
]

const quickCommands = ["help", "apps", "files", "theme", "wallpaper"]

const welcomeBanner = String.raw``

/** "Bevel (1995)", or just the label when there is no era or it repeats the label. */
function describeTheme(theme: DesktopThemeDefinition) {
    return theme.era && theme.era !== theme.label ? `${theme.label} (${theme.era})` : theme.label
}

/** Id of the hidden theme that the unlisted `crt` command switches on. */
const crtThemeId = "terminal"

function normalize(value: string) {
    return value.trim().toLowerCase()
}

function fileLabel(file: DesktopFile) {
    return file.kind === "folder" ? `${file.name}/` : file.name
}

function isTextFile(file: DesktopFile) {
    return file.kind === "text" || file.kind === "markdown" || Boolean(file.content)
}

function tokenize(input: string): string[] {
    const tokens: string[] = []
    const matcher = /"([^"]*)"|'([^']*)'|(\S+)/g
    let match: RegExpExecArray | null

    while ((match = matcher.exec(input))) {
        tokens.push(match[1] ?? match[2] ?? match[3])
    }

    return tokens
}

function flattenFiles(files: DesktopFile[]): DesktopFile[] {
    return files.flatMap((file) => [file, ...(file.children ? flattenFiles(file.children) : [])])
}

function findFilePath(files: DesktopFile[], id: string, parents: DesktopFile[] = []): DesktopFile[] | undefined {
    for (const file of files) {
        const path = [...parents, file]
        if (file.id === id) return path

        if (file.children) {
            const childPath = findFilePath(file.children, id, path)
            if (childPath) return childPath
        }
    }

    return undefined
}

function currentFolderFromPath(path: DesktopFile[]) {
    const file = path[path.length - 1]
    return file?.kind === "folder" ? file : undefined
}

function childrenForPath(files: DesktopFile[], path: DesktopFile[]) {
    return currentFolderFromPath(path)?.children || files
}

function pathLabel(path: DesktopFile[]) {
    return path.length === 0 ? "~" : `~/${path.map((file) => file.name).join("/")}`
}

function findChild(children: DesktopFile[], segment: string) {
    const needle = normalize(segment)
    return children.find((file) => {
        return (
            normalize(file.id) === needle ||
            normalize(file.name) === needle ||
            normalize(file.name.replace(/\.[^.]+$/, "")) === needle
        )
    })
}

function resolvePath(files: DesktopFile[], cwd: DesktopFile[], input?: string): ResolvedPath | undefined {
    if (!input || input === ".") return { path: cwd, file: currentFolderFromPath(cwd) }
    if (input === "/" || input === "~") return { path: [] }

    let path = input.startsWith("/") || input.startsWith("~/") ? [] : [...cwd]
    const segments = input.replace(/^~?\//, "").split("/").filter(Boolean)

    for (const segment of segments) {
        if (segment === ".") continue
        if (segment === "..") {
            path = path.slice(0, -1)
            continue
        }

        const child = findChild(childrenForPath(files, path), segment)
        if (!child) return undefined
        path = [...path, child]
    }

    return { path, file: path[path.length - 1] }
}

function renderRows(rows: Array<[ReactNode, ReactNode]>) {
    return (
        <div className="grid gap-1">
            {rows.map(([label, value], index) => (
                <div className="grid grid-cols-[120px_minmax(0,1fr)] gap-3" key={index}>
                    <span className="text-[#60a5fa]">{label}</span>
                    <span className="min-w-0 break-words">{value}</span>
                </div>
            ))}
        </div>
    )
}

function TerminalApp() {
    const {
        apps,
        closeWindow,
        files,
        focusedWindow,
        openApp,
        openFile,
        restoreWindow,
        colorScheme,
        colorSchemes,
        setColorScheme,
        setTheme,
        setWallpaper,
        theme,
        themes,
        wallpaper,
        wallpapers,
        windows,
    } = useDesktop()
    const [cwd, setCwd] = useState<DesktopFile[]>([])
    const [input, setInput] = useState("")
    const [terminalHistory, setTerminalHistory] = useState<string[]>([])
    const [historyIndex, setHistoryIndex] = useState<number>()
    const [lines, setLines] = useState<TerminalLine[]>([
        {
            id: 1,
            tone: "accent",
            node: <pre className="m-0 whitespace-pre text-[#67e8f9]">{welcomeBanner}</pre>,
        },
        {
            id: 2,
            tone: "success",
            node: "Interactive desktop shell. Type `help` to explore apps, files, windows, themes, and wallpapers.",
        },
        {
            id: 3,
            tone: "muted",
            node: "Licensed under MIT. Copyright (c) Teles.",
        },
    ])
    const lineIdRef = useRef(4)
    /** The theme to return to on `crt off`. */
    const themeBeforeCrtRef = useRef<string>()
    const inputRef = useRef<HTMLInputElement>(null)
    const scrollRef = useRef<HTMLDivElement>(null)

    const currentPrompt = `teles@desktop:${pathLabel(cwd)}$`
    const activeWindows = windows.filter((window) => window.status !== "closing")

    useEffect(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
    }, [lines])

    const nextLine = (tone: LineTone, node: ReactNode): TerminalLine => ({
        id: lineIdRef.current++,
        tone,
        node,
    })

    const findApp = (target: string) => {
        const needle = normalize(target)
        return apps.find((app) => normalize(app.id) === needle || normalize(app.name) === needle)
    }

    const findFile = (target: string) => {
        const byPath = resolvePath(files, cwd, target)
        if (byPath?.file) return byPath.file

        const needle = normalize(target)
        return flattenFiles(files).find((file) => {
            return (
                normalize(file.id) === needle ||
                normalize(file.name) === needle ||
                normalize(file.name.replace(/\.[^.]+$/, "")) === needle
            )
        })
    }

    const matchWindows = (target: string): DesktopWindow[] => {
        const needle = normalize(target)
        return activeWindows.filter((window) => {
            const app = apps.find((candidate) => candidate.id === window.appId)
            return (
                normalize(window.id).includes(needle) ||
                normalize(window.title).includes(needle) ||
                normalize(window.appId) === needle ||
                Boolean(app && normalize(app.name) === needle)
            )
        })
    }

    const treeLines = (entries: DesktopFile[], depth = 0): ReactNode[] => {
        return entries.flatMap((file) => {
            const prefix = `${"  ".repeat(depth)}- `
            return [
                <div key={`${file.id}-${depth}`}>
                    <span className={file.kind === "folder" ? "text-[#facc15]" : "text-[#d7ffe3]"}>
                        {prefix}
                        {fileLabel(file)}
                    </span>
                </div>,
                ...(file.children ? treeLines(file.children, depth + 1) : []),
            ]
        })
    }

    const runCommand = (rawCommand: string): TerminalLine[] => {
        const tokens = tokenize(rawCommand)
        const [command = "", ...args] = tokens
        const rest = rawCommand.slice(command.length).trim()

        switch (normalize(command)) {
            case "help":
                return [
                    nextLine(
                        "normal",
                        renderRows([
                            ["ls [path]", "List files and folders."],
                            ["cd <path>", "Move through the desktop file tree."],
                            ["pwd", "Print the current folder."],
                            ["cat <file>", "Print a text or markdown file."],
                            ["open <target>", "Open an app or file by name, id, or path."],
                            ["apps", "List registered apps."],
                            ["windows", "List open and minimized windows."],
                            ["focus <target>", "Restore/focus a matching window."],
                            ["close <target|all>", "Close matching windows."],
                            ["theme [name]", "Read or change the desktop theme."],
                            ["mode [light|dark]", "Read or change light or dark mode."],
                            ["wallpaper [name]", "Read or change wallpaper."],
                            ["tree [path]", "Print a folder tree."],
                            ["inspect <target>", "Show metadata for an app, file, or window."],
                            ["history", "Show commands used in this session."],
                            ["echo/date/whoami", "Small classic shell commands."],
                            ["clear", "Clear the terminal."],
                        ])
                    ),
                    nextLine("muted", "Not every command is listed here."),
                ]

            case "ls": {
                const resolved = resolvePath(files, cwd, args[0])
                if (!resolved) return [nextLine("error", `No such file or folder: ${args[0]}`)]
                const children =
                    resolved.file?.kind === "folder" || !resolved.file
                        ? childrenForPath(files, resolved.path)
                        : [resolved.file]

                if (children.length === 0) return [nextLine("muted", "No files.")]

                return [
                    nextLine(
                        "normal",
                        <div className="grid gap-1">
                            {children.map((file) => (
                                <span
                                    className={file.kind === "folder" ? "text-[#facc15]" : "text-[#93c5fd]"}
                                    key={file.id}
                                >
                                    {fileLabel(file)}
                                </span>
                            ))}
                        </div>
                    ),
                ]
            }

            case "cd": {
                const target = args[0] || "~"
                const resolved = resolvePath(files, cwd, target)
                if (!resolved) return [nextLine("error", `No such folder: ${target}`)]
                if (resolved.file && resolved.file.kind !== "folder") {
                    return [nextLine("error", `${resolved.file.name} is not a folder.`)]
                }

                setCwd(resolved.path)
                return [nextLine("muted", pathLabel(resolved.path))]
            }

            case "pwd":
                return [nextLine("normal", pathLabel(cwd))]

            case "cat": {
                if (!args[0]) return [nextLine("error", "Usage: cat <file>")]
                const file = findFile(args.join(" "))
                if (!file) return [nextLine("error", `No such file: ${args.join(" ")}`)]
                if (file.kind === "folder") return [nextLine("error", `${file.name} is a folder.`)]
                if (!isTextFile(file)) return [nextLine("error", `${file.name} does not have text content.`)]
                return [
                    nextLine(
                        "normal",
                        <pre className="m-0 whitespace-pre-wrap text-[#d7ffe3]">{file.content || ""}</pre>
                    ),
                ]
            }

            case "open":
            case "launch": {
                const target = args.join(" ")
                if (!target && normalize(command) === "open") {
                    openApp("file-explorer")
                    return [nextLine("success", "Opened Files.")]
                }

                const app = findApp(target === "game" ? "tile-tap" : target)
                if (app) {
                    openApp(app.id)
                    return [nextLine("success", `Opened app: ${app.name}`)]
                }

                const file = findFile(target || ".")
                if (file) {
                    openFile(file.id)
                    return [nextLine("success", `Opened file: ${file.name}`)]
                }

                return [nextLine("error", `Nothing matched: ${target}`)]
            }

            case "apps":
                return [
                    nextLine(
                        "normal",
                        renderRows(
                            apps.map((app) => [app.id, `${app.name}${app.showOnDesktop === false ? " (hidden)" : ""}`])
                        )
                    ),
                ]

            case "windows":
                if (activeWindows.length === 0) return [nextLine("muted", "No active windows.")]
                return [
                    nextLine(
                        "normal",
                        renderRows(
                            [...activeWindows]
                                .sort((left, right) => right.zIndex - left.zIndex)
                                .map((window) => [
                                    window.id,
                                    `${focusedWindow?.id === window.id ? "*" : " "} ${window.title} [${window.status}]`,
                                ])
                        )
                    ),
                ]

            case "focus": {
                const target = args.join(" ")
                const window = target ? matchWindows(target)[0] : focusedWindow
                if (!window) return [nextLine("error", "No matching window.")]
                restoreWindow(window.id)
                return [nextLine("success", `Focused: ${window.title}`)]
            }

            case "close": {
                const target = args.join(" ")
                if (!target) return [nextLine("error", "Usage: close <window|app|all>")]
                const matches = normalize(target) === "all" ? activeWindows : matchWindows(target)
                if (matches.length === 0) return [nextLine("error", "No matching windows.")]
                matches.forEach((window) => closeWindow(window.id))
                return [nextLine("success", `Closing ${matches.length} window${matches.length === 1 ? "" : "s"}.`)]
            }

            case "theme": {
                const listed = listDesktopThemes(themes)
                const usage = `Usage: theme ${listed.map((candidate) => candidate.label.toLowerCase()).join("|")}`
                const current = themes.find((candidate) => candidate.id === theme)
                if (!args[0]) {
                    return [
                        nextLine("normal", `Theme: ${current ? describeTheme(current) : theme}`),
                        nextLine("muted", usage),
                    ]
                }

                const name = args[0].toLowerCase()
                // `theme light|dark` changed the color scheme before themes existed.
                if (name === "light" || name === "dark") return runCommand(`mode ${name}`)

                const match = matchDesktopTheme(themes, name)
                if (!match) return [nextLine("error", usage)]
                setTheme(match.id)
                return [nextLine("success", `Theme set to ${describeTheme(match)}.`)]
            }

            // Unlisted: switches the hidden phosphor theme on and off.
            case "crt": {
                const tube = themes.find((candidate) => candidate.id === crtThemeId)
                if (!tube) return [nextLine("error", "crt: no tube installed.")]

                const isOn = theme === tube.id
                const action = normalize(args[0] ?? (isOn ? "off" : "on"))
                if (action !== "on" && action !== "off") return [nextLine("error", "Usage: crt [on|off]")]

                if (action === "off") {
                    if (!isOn) return [nextLine("muted", "The tube is already off.")]
                    const back = matchDesktopTheme(themes, themeBeforeCrtRef.current) ?? listDesktopThemes(themes)[0]
                    if (!back) return [nextLine("error", "crt: nothing to go back to.")]
                    setTheme(back.id)
                    return [nextLine("success", `Tube off. Back to ${describeTheme(back)}.`)]
                }

                if (isOn) return [nextLine("muted", "The tube is already warm. Type `crt off` to switch it off.")]
                themeBeforeCrtRef.current = theme
                setTheme(tube.id)
                return [
                    nextLine("muted", "Degaussing..."),
                    nextLine("muted", "Warming up the phosphor..."),
                    nextLine("success", "CRT on. Type `crt off` to go back."),
                ]
            }

            case "mode":
                if (!args[0]) return [nextLine("normal", `Mode: ${colorScheme}`)]
                if (args[0] !== "light" && args[0] !== "dark") return [nextLine("error", "Usage: mode light|dark")]
                if (!colorSchemes.includes(args[0])) {
                    const label = themes.find((candidate) => candidate.id === theme)?.label ?? theme
                    return [nextLine("error", `The ${label} theme only supports ${colorSchemes.join(" and ")} mode.`)]
                }
                setColorScheme(args[0])
                return [nextLine("success", `Mode set to ${args[0]}.`)]

            case "wallpaper":
                if (!args[0]) return [nextLine("normal", `Wallpaper: ${wallpaper}`)]
                if (!findDesktopWallpaper(wallpapers, args[0])) {
                    return [nextLine("error", `Usage: wallpaper ${wallpapers.map((option) => option.id).join("|")}`)]
                }
                setWallpaper(args[0])
                return [nextLine("success", `Wallpaper set to ${args[0]}.`)]

            case "tree": {
                const resolved = resolvePath(files, cwd, args[0])
                if (!resolved) return [nextLine("error", `No such folder: ${args[0]}`)]
                if (resolved.file && resolved.file.kind !== "folder")
                    return [nextLine("error", `${resolved.file.name} is not a folder.`)]
                return [nextLine("normal", <div>{treeLines(childrenForPath(files, resolved.path))}</div>)]
            }

            case "inspect": {
                const target = args.join(" ")
                if (!target) return [nextLine("error", "Usage: inspect <app|file|window>")]

                const app = findApp(target)
                if (app) {
                    return [
                        nextLine(
                            "normal",
                            renderRows([
                                ["type", "app"],
                                ["id", app.id],
                                ["name", app.name],
                                ["desktop", String(app.showOnDesktop !== false)],
                                ["taskbar", String(app.showInTaskbar !== false)],
                            ])
                        ),
                    ]
                }

                const file = findFile(target)
                if (file) {
                    const path = findFilePath(files, file.id) || [file]
                    return [
                        nextLine(
                            "normal",
                            renderRows([
                                ["type", "file"],
                                ["id", file.id],
                                ["name", file.name],
                                ["kind", file.kind],
                                ["path", pathLabel(path)],
                            ])
                        ),
                    ]
                }

                const window = matchWindows(target)[0]
                if (window) {
                    return [
                        nextLine(
                            "normal",
                            renderRows([
                                ["type", "window"],
                                ["id", window.id],
                                ["title", window.title],
                                ["app", window.appId],
                                ["status", window.status],
                                ["z", window.zIndex],
                            ])
                        ),
                    ]
                }

                return [nextLine("error", `Nothing matched: ${target}`)]
            }

            case "history":
                return terminalHistory.length
                    ? terminalHistory.map((item, index) => nextLine("muted", `${index + 1}  ${item}`))
                    : [nextLine("muted", "No commands yet.")]

            case "echo":
                return [nextLine("normal", rest)]

            case "date":
                return [nextLine("normal", new Date().toString())]

            case "whoami":
                return [nextLine("accent", "teles")]

            default:
                return [nextLine("error", `${command}: command not found. Type 'help'.`)]
        }
    }

    const execute = () => {
        const command = input.trim()
        if (!command) return

        if (normalize(command) === "clear") {
            setLines([])
            setInput("")
            setTerminalHistory((items) => [...items, command])
            setHistoryIndex(undefined)
            return
        }

        const commandLine = nextLine(
            "accent",
            <>
                <span className="text-[#34d399]">{currentPrompt}</span>{" "}
                <span className="text-[#bfdbfe]">{command}</span>
            </>
        )
        const output = runCommand(command)
        setLines((items) => [...items, commandLine, ...output])
        setTerminalHistory((items) => [...items, command])
        setHistoryIndex(undefined)
        setInput("")
    }

    const completionCandidates = useMemo(() => {
        const childNames = childrenForPath(files, cwd).flatMap((file) => [file.name, file.id])
        const appNames = apps.flatMap((app) => [app.name, app.id])
        return [...commands, ...childNames, ...appNames].filter(Boolean)
    }, [apps, cwd, files])

    const autocomplete = () => {
        const match = input.match(/(^|\s)([^\s]*)$/)
        const currentToken = match?.[2] || ""
        const prefix = input.slice(0, input.length - currentToken.length)
        const matches = completionCandidates.filter((candidate) =>
            normalize(candidate).startsWith(normalize(currentToken))
        )

        if (matches.length === 1) {
            setInput(`${prefix}${matches[0]}`)
            return
        }

        if (matches.length > 1) {
            setLines((items) => [
                ...items,
                nextLine("muted", matches.slice(0, 12).join("  ") + (matches.length > 12 ? " ..." : "")),
            ])
        }
    }

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter") {
            event.preventDefault()
            execute()
            return
        }

        if (event.key === "Tab") {
            event.preventDefault()
            autocomplete()
            return
        }

        if (event.key === "ArrowUp") {
            event.preventDefault()
            if (terminalHistory.length === 0) return
            const nextIndex = historyIndex == null ? terminalHistory.length - 1 : Math.max(0, historyIndex - 1)
            setHistoryIndex(nextIndex)
            setInput(terminalHistory[nextIndex])
            return
        }

        if (event.key === "ArrowDown") {
            event.preventDefault()
            if (historyIndex == null) return
            const nextIndex = historyIndex + 1
            if (nextIndex >= terminalHistory.length) {
                setHistoryIndex(undefined)
                setInput("")
            } else {
                setHistoryIndex(nextIndex)
                setInput(terminalHistory[nextIndex])
            }
        }
    }

    const toneClass: Record<LineTone, string> = {
        accent: "text-[#7dd3fc]",
        error: "text-[#f87171]",
        muted: "text-[#93a39a]",
        normal: "text-[#d7ffe3]",
        success: "text-[#86efac]",
        warning: "text-[#facc15]",
    }

    return (
        <div
            className="h-full min-h-full grid grid-rows-[minmax(0,1fr)_auto] bg-[#07120f] text-[#d7ffe3] font-mono text-[12.5px]"
            onClick={() => inputRef.current?.focus()}
        >
            <div className="min-h-0 overflow-auto p-4 leading-[1.55]" ref={scrollRef}>
                {lines.map((line) => (
                    <div className={`${toneClass[line.tone]} whitespace-pre-wrap`} key={line.id}>
                        {line.node}
                    </div>
                ))}
            </div>
            <form
                className="border-t border-[#1f3a32] bg-[#091812] px-4 py-2"
                onSubmit={(event) => {
                    event.preventDefault()
                    execute()
                }}
            >
                <div
                    className="hidden in-[.desktop-ui--mobile]:flex gap-1.5 mb-2 overflow-x-auto pb-px"
                    aria-label="Common commands"
                >
                    {quickCommands.map((command) => (
                        <button
                            key={command}
                            className="min-h-8 flex-none border border-[#1f3a32] rounded-full bg-[#0d231a] px-2.5 text-[12px] text-[#86efac] cursor-pointer hover:border-[#34d399] hover:bg-[#123124] focus-visible:border-[#34d399] focus-visible:bg-[#123124]"
                            type="button"
                            onClick={() => {
                                setInput(command)
                                inputRef.current?.focus()
                            }}
                        >
                            {command}
                        </button>
                    ))}
                </div>
                <label className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2">
                    <span className="text-[#34d399]">{currentPrompt}</span>
                    <input
                        ref={inputRef}
                        aria-label="Terminal command"
                        autoFocus
                        className="min-w-0 border-0 bg-transparent text-[#bfdbfe] outline-none caret-[#facc15]"
                        autoCapitalize="off"
                        autoComplete="off"
                        autoCorrect="off"
                        spellCheck={false}
                        value={input}
                        onChange={(event) => setInput(event.target.value)}
                        onKeyDown={onKeyDown}
                    />
                </label>
            </form>
        </div>
    )
}

export const desktopApp = defineDesktopApp({
    id: "terminal",
    name: "Terminal",
    icon: "command",
    component: TerminalApp,
    defaultSize: { width: 760, height: 480 },
    minSize: { width: 460, height: 320 },
    showOnDesktop: true,
    order: 30,
})
