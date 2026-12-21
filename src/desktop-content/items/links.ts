import { defineDesktopFile } from "../../desktop-ui"

export const desktopFile = defineDesktopFile({
    id: "links",
    name: "Links",
    kind: "folder",
    icon: "link",
    order: 80,
    children: [
        {
            id: "home",
            name: "teles.dev.br",
            kind: "url",
            url: "https://teles.dev.br",
        },
        {
            id: "projects",
            name: "All projects",
            kind: "url",
            url: "https://teles.dev.br/projects",
        },
        {
            id: "boopups-site",
            name: "boopups.com",
            kind: "url",
            url: "https://boopups.com",
        },
        {
            id: "pairmodoro-site",
            name: "pairmodoro.com",
            kind: "url",
            url: "https://pairmodoro.com",
        },
        {
            id: "visual-csp-repo",
            name: "visual-csp (GitHub)",
            kind: "url",
            url: "https://github.com/teles/visual-csp",
        },
        {
            id: "github-profile",
            name: "github.com/teles",
            kind: "url",
            url: "https://github.com/teles",
        },
    ],
})
