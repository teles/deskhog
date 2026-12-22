import { DesktopIconView, defineDesktopWidget } from "../../../desktop-ui"
import { resolveContentIcon } from "../../icons"
import { featuredProjects, projectsCatalog } from "../../projects"

function FeaturedProjectsWidget() {
    const count = featuredProjects.length

    return (
        <div className="grid gap-1">
            {featuredProjects.map((project) => (
                <a
                    className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5 rounded-desk p-1.5 text-desk-text no-underline hover:bg-desk-accent-soft"
                    href={project.href}
                    key={project.id}
                    rel="noreferrer"
                    target="_blank"
                >
                    <DesktopIconView icon={resolveContentIcon(project.icon)} size={32} variant="tile" />
                    <span className="min-w-0 grid">
                        <strong className="truncate">{project.name}</strong>
                        <span className="text-[12px] text-desk-muted line-clamp-2">{project.description}</span>
                    </span>
                </a>
            ))}
            <a
                className="mt-1 px-1.5 text-[12px] text-desk-muted no-underline hover:text-desk-text"
                href={projectsCatalog.href}
                rel="noreferrer"
                target="_blank"
            >
                {count} {count === 1 ? "project" : "projects"} · See all →
            </a>
        </div>
    )
}

export const desktopWidget = defineDesktopWidget({
    id: "featured-projects",
    title: "Featured projects",
    size: "large",
    component: FeaturedProjectsWidget,
    action: { label: "About", onSelect: (desktop) => desktop.openApp("about") },
    showOnMobile: false,
    order: 30,
})
