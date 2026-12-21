import { defineDesktopApp } from "../../../desktop-ui"

function AboutApp() {
    return (
        <div className="min-h-full p-6 leading-[1.55] select-text">
            <h1 className="mt-0">Reusable desktop UI</h1>
            <p>
                This demo is powered by a registry in <code>src/desktop-content</code>. Markdown files and TSX modules
                become desktop apps, files, and custom viewers without adding product-specific logic to the reusable
                library.
            </p>
            <div className="grid gap-2.5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))" }}>
                <div className="border border-desk-border rounded-desk p-3 bg-desk-bg-soft">
                    <strong>Windows</strong>
                    <p>Drag, resize, minimize, maximize, snap, close, and cycle with keyboard shortcuts.</p>
                </div>
                <div className="border border-desk-border rounded-desk p-3 bg-desk-bg-soft">
                    <strong>Content</strong>
                    <p>Drop in Markdown with frontmatter or TSX modules for apps, games, files, and viewers.</p>
                </div>
                <div className="border border-desk-border rounded-desk p-3 bg-desk-bg-soft">
                    <strong>Library</strong>
                    <p>The core desktop UI remains brand-neutral and only consumes typed apps/files/viewers.</p>
                </div>
            </div>
        </div>
    )
}

export const desktopApp = defineDesktopApp({
    id: "about",
    name: "About",
    icon: "info",
    component: AboutApp,
    defaultSize: { width: 720, height: 470 },
    showOnDesktop: true,
    singleInstance: true,
    order: 10,
})
