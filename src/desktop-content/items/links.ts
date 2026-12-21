import { defineDesktopFile } from "../../desktop-ui"

export const desktopFile = defineDesktopFile({
    id: "links",
    name: "Links",
    kind: "folder",
    icon: "link",
    order: 80,
    children: [
        {
            id: "teles",
            name: "teles.dev.br",
            kind: "url",
            url: "https://teles.dev.br",
        },
    ],
})
