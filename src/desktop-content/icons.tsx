import type { DesktopIcon, DesktopIconSpec } from "../desktop-ui"

/**
 * Icon tokens used by content items, in frontmatter (`icon: docs`) or definitions (`icon: "docs"`). Each
 * maps to a library glyph and an item color; the active theme decides how they are drawn.
 */
export const contentIcons = {
    app: { glyph: "app", color: "#7b5cd6" },
    camera: { glyph: "camera", color: "#e8792f" },
    command: { glyph: "terminal", color: "#9ccf5a" },
    csv: { glyph: "table", color: "#2f9e62" },
    docs: { glyph: "book", color: "#2f5bd3" },
    edit: { glyph: "edit", color: "#f2b630" },
    file: { glyph: "text", color: "#6f7f91" },
    folder: { glyph: "folder", color: "#f2b630" },
    game: { glyph: "game", color: "#d9463b" },
    grid: { glyph: "chart", color: "#2a9d8f" },
    idea: { glyph: "idea", color: "#f2b630" },
    info: { glyph: "info", color: "#2f5bd3" },
    link: { glyph: "globe", color: "#2a9d8f" },
    notes: { glyph: "notes", color: "#f2b630" },
    openFolder: { glyph: "folder-open", color: "#f2b630" },
    settings: { glyph: "settings", color: "#7a7468" },
    // Projects
    pairmodoro: { glyph: "timer", color: "#d9463b" },
    boopups: { glyph: "sparkles", color: "#d64f9a" },
    "visual-csp": { glyph: "shield", color: "#2f9e62" },
} satisfies Record<string, DesktopIconSpec>

export type DesktopIconToken = keyof typeof contentIcons

/** Resolves a content icon token. Other glyph names and React elements pass through unchanged. */
export function resolveContentIcon(icon: DesktopIcon | undefined): DesktopIcon | undefined {
    if (!icon) return undefined
    if (typeof icon === "string" && icon in contentIcons) return contentIcons[icon as DesktopIconToken]
    return icon
}
