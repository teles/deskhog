import type { DesktopIconToken } from "./icons"

export interface FeaturedProject {
    id: string
    name: string
    href: string
    description: string
    icon: DesktopIconToken
}

/** Projects shown in the About window and the Featured projects widget. */
export const featuredProjects: FeaturedProject[] = [
    {
        id: "boopups",
        name: "boopups.com",
        href: "https://boopups.com",
        description: "Interactive experiments and playful web tools.",
        icon: "boopups",
    },
    {
        id: "pairmodoro",
        name: "pairmodoro.com",
        href: "https://pairmodoro.com",
        description: "Pomodoro flow designed for pair programming sessions.",
        icon: "pairmodoro",
    },
    {
        id: "visual-csp",
        name: "visual-csp",
        href: "https://github.com/teles/visual-csp",
        description: "Visual CSP editor and playground.",
        icon: "visual-csp",
    },
]

/** Where the full list of projects lives. */
export const projectsCatalog = {
    name: "More projects",
    href: "https://teles.dev.br/projects",
    description: "See the full catalog of shipped side projects.",
}
