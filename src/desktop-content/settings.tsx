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
    mobileDock: [{ id: "file:data", icon: resolveContentIcon("csv") }, "app:about", "app:settings"],
}
