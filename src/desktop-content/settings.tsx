import type { DesktopSettings } from "../desktop-ui"
import { resolveContentIcon } from "./icons"

/** Site-level configuration for the demo desktop. Content items live in `./items`. */
export const desktopSettings: DesktopSettings = {
    title: "Teles OS",
    storageKey: "web-desktop-ui-demo",
    wallpaper: "hills",
    openOnSingleClick: false,
    // Links such as ?theme=1995 open the desktop in that theme.
    allowThemeFromUrl: true,
    // "View as website": the same content as a plain page, for visitors who prefer one.
    website: {
        tagline: "Side projects and experiments.",
        sections: ["app:about", { id: "file:docs-readme", title: "Docs" }, "file:links"],
    },
    mobileDock: [{ id: "file:data", icon: resolveContentIcon("csv") }, "app:about", "app:settings"],
}
