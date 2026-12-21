import { defineDesktopApp } from "../../../desktop-ui"

const featuredProjects = [
    {
        id: "boopups",
        name: "boopups.com",
        href: "https://boopups.com",
        description: "Interactive experiments and playful web tools.",
    },
    {
        id: "pairmodoro",
        name: "pairmodoro.com",
        href: "https://pairmodoro.com",
        description: "Pomodoro flow designed for pair programming sessions.",
    },
    {
        id: "visual-csp",
        name: "visual-csp",
        href: "https://github.com/teles/visual-csp",
        description: "Visual CSP editor and playground.",
    },
    {
        id: "more-projects",
        name: "More projects",
        href: "https://teles.dev.br/projects",
        description: "See the full catalog of shipped side projects.",
    },
]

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

            <section className="mt-5 grid gap-2.5">
                <h2 className="m-0 text-[16px]">Featured projects</h2>
                <div className="grid gap-2.5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))" }}>
                    {featuredProjects.map((project) => (
                        <a
                            className="block rounded-desk border border-desk-border bg-desk-bg-soft p-3 text-desk-text no-underline hover:border-desk-border-strong"
                            href={project.href}
                            key={project.id}
                            rel="noreferrer"
                            target="_blank"
                        >
                            <strong>{project.name}</strong>
                            <p className="m-0 mt-1 text-[13px] text-desk-muted">{project.description}</p>
                        </a>
                    ))}
                </div>
            </section>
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
