import { useEffect, useMemo, useRef } from "react"
import { FileViewerApp } from "../apps/FileViewerApp"
import { useDesktop } from "../DesktopContext"
import { findFile } from "../fileTree"
import type { DesktopApp, DesktopFile, DesktopIcon, DesktopWebsiteSection } from "../types"
import { useWallpaperStyle } from "../useWallpaperStyle"
import { DesktopIconView } from "./DesktopIconView"

type ResolvedSection =
    | { anchor: string; title: string; icon?: DesktopIcon; kind: "app"; app: DesktopApp }
    | { anchor: string; title: string; icon?: DesktopIcon; kind: "file"; file: DesktopFile }

function sectionAnchor(id: string) {
    return `section-${id.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`
}

/** Resolves the configured section ids against the registered apps and files, skipping unknown ids. */
export function resolveWebsiteSections(
    sections: DesktopWebsiteSection[],
    apps: DesktopApp[],
    files: DesktopFile[]
): ResolvedSection[] {
    return sections.flatMap((entry): ResolvedSection[] => {
        const { id, title } = typeof entry === "string" ? { id: entry, title: undefined } : entry
        const anchor = sectionAnchor(id)

        if (id.startsWith("app:")) {
            const app = apps.find((candidate) => candidate.id === id.slice("app:".length))
            return app ? [{ anchor, title: title ?? app.name, icon: app.icon, kind: "app", app }] : []
        }

        if (id.startsWith("file:")) {
            const file = findFile(files, id.slice("file:".length))
            return file ? [{ anchor, title: title ?? file.name, icon: file.icon, kind: "file", file }] : []
        }

        return []
    })
}

function LinkRow({ file }: { file: DesktopFile }) {
    return (
        <a className="desktop-ui__website-link" href={file.url} rel="noreferrer" target="_blank">
            <span>{file.name}</span>
            <DesktopIconView icon="external" size={14} variant="inline" />
        </a>
    )
}

function FileSection({ file }: { file: DesktopFile }) {
    if (file.kind === "url" && file.url) return <LinkRow file={file} />

    if (file.kind === "folder") {
        const children = file.children ?? []
        if (children.length === 0) return <p className="desktop-ui__website-empty">Nothing here yet.</p>

        return (
            <ul className="desktop-ui__website-list">
                {children.map((child) => (
                    <li key={child.id}>
                        {child.kind === "url" && child.url ? (
                            <LinkRow file={child} />
                        ) : (
                            <details className="desktop-ui__website-details">
                                <summary>{child.name}</summary>
                                <FileSection file={child} />
                            </details>
                        )}
                    </li>
                ))}
            </ul>
        )
    }

    return <FileViewerApp data={{ fileId: file.id }} windowId={`website:${file.id}`} />
}

function SectionContent({ section }: { section: ResolvedSection }) {
    if (section.kind === "file") return <FileSection file={section.file} />
    const App = section.app.component
    return <App windowId={`website:${section.app.id}`} />
}

/**
 * The website view: a scrolling page with the site title, a header that links to each configured section, the
 * sections themselves, and a footer. It uses the active theme's tokens and wallpaper, and offers the way back to
 * the desktop. `DesktopShell` and `MobileShell` render it while `view` is `"website"`.
 */
export function DesktopWebsite() {
    const { apps, files, setView, settings, wallpaper, windows } = useDesktop()
    const wallpaperStyle = useWallpaperStyle()
    const website = settings.website
    const sections = useMemo(
        () => resolveWebsiteSections(website?.sections ?? [], apps, files),
        [apps, files, website?.sections]
    )

    // A section that opens a window (an app button, a file link) needs the desktop to show it.
    const knownWindowIds = useRef(new Set(windows.map((window) => window.id)))
    useEffect(() => {
        if (windows.some((window) => !knownWindowIds.current.has(window.id))) setView("desktop")
    }, [setView, windows])

    const backToDesktop = (
        <button
            className="desktop-ui__button desktop-ui__website-toggle"
            onClick={() => setView("desktop")}
            type="button"
        >
            <DesktopIconView icon="monitor" size={15} variant="inline" />
            View as desktop
        </button>
    )

    return (
        <div
            className={`desktop-ui desktop-ui--website desktop-ui--wallpaper-${wallpaper} fixed inset-0 overflow-y-auto text-desk-text`}
            style={wallpaperStyle}
        >
            <header className="desktop-ui__website-header">
                <a className="desktop-ui__brand desktop-ui__website-brand" href="#website-top">
                    <span aria-hidden className="desktop-ui__brand-mark" />
                    {settings.title}
                </a>
                <nav aria-label="Sections" className="desktop-ui__website-nav">
                    {sections.map((section) => (
                        <a href={`#${section.anchor}`} key={section.anchor}>
                            {section.title}
                        </a>
                    ))}
                </nav>
                {backToDesktop}
            </header>

            <div className="desktop-ui__website-hero" id="website-top">
                <div className="desktop-ui__website-hero-card">
                    <h1>{settings.title}</h1>
                    {website?.tagline && <p>{website.tagline}</p>}
                </div>
            </div>

            <main className="desktop-ui__website-main">
                {sections.map((section) => (
                    <section
                        aria-labelledby={`${section.anchor}-title`}
                        className="desktop-ui__website-section"
                        id={section.anchor}
                        key={section.anchor}
                    >
                        <h2 className="desktop-ui__website-section-title" id={`${section.anchor}-title`}>
                            {section.icon && <DesktopIconView icon={section.icon} size={28} variant="tile" />}
                            {section.title}
                        </h2>
                        <div className="desktop-ui__website-section-body">
                            <SectionContent section={section} />
                        </div>
                    </section>
                ))}
            </main>

            <footer className="desktop-ui__website-footer">
                <span>{website?.footer ?? settings.title}</span>
                {backToDesktop}
            </footer>
        </div>
    )
}
