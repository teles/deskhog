import { describe, expect, it, vi } from "vitest"
import { getAppearanceMenuItems } from "../appearanceMenu"
import type { DesktopMenuItem, DesktopMenuSubmenuItem } from "../menuTypes"
import type { DesktopThemeDefinition } from "../types"

const themes: DesktopThemeDefinition[] = [
    { id: "plain", label: "Plain", colorSchemes: ["light", "dark"], icons: "outline-tile" },
    { id: "mono", label: "Mono", era: "1984", colorSchemes: ["light"], icons: "pixel" },
    { id: "secret", label: "Secret", hidden: true, colorSchemes: ["dark"], icons: "phosphor" },
]

function menu(overrides: Partial<Parameters<typeof getAppearanceMenuItems>[0]> = {}) {
    return getAppearanceMenuItems({
        theme: "plain",
        themes,
        colorScheme: "light",
        colorSchemes: ["light", "dark"],
        wallpaper: "a",
        wallpapers: [
            { id: "a", label: "A", background: "red" },
            { id: "b", label: "B", background: "blue" },
        ],
        setTheme: vi.fn(),
        setColorScheme: vi.fn(),
        setWallpaper: vi.fn(),
        ...overrides,
    })
}

const submenu = (items: DesktopMenuItem[], label: string) =>
    items.find((item): item is DesktopMenuSubmenuItem => item.type === "submenu" && item.label === label)

describe("getAppearanceMenuItems", () => {
    it("lists visible themes with their era and marks the active one", () => {
        const setTheme = vi.fn()
        const themeMenu = submenu(menu({ setTheme }), "Theme")

        expect(themeMenu?.items.map((item) => (item.type === "separator" ? "-" : item.label))).toEqual([
            "Plain",
            "Mono (1984)",
        ])
        expect(themeMenu?.items[0]).toMatchObject({ icon: "check" })

        const mono = themeMenu?.items[1]
        if (mono?.type !== undefined && mono?.type !== "item") throw new Error("expected an action item")
        mono?.onSelect?.()
        expect(setTheme).toHaveBeenCalledWith("mono")
    })

    it("lists a hidden theme only while it is active", () => {
        const labels = (items: DesktopMenuItem[]) =>
            submenu(items, "Theme")?.items.map((item) => (item.type === "separator" ? "-" : item.label))
        const active = menu({ theme: "secret", colorScheme: "dark", colorSchemes: ["dark"] })

        expect(labels(menu())).not.toContain("Secret")
        expect(labels(active)).toEqual(["Plain", "Mono (1984)", "Secret"])
        expect(submenu(active, "Theme")?.items[2]).toMatchObject({ icon: "check" })
    })

    it("leaves out submenus that would offer a single choice", () => {
        const items = menu({
            themes: [themes[0], themes[2]],
            colorSchemes: ["light"],
            wallpapers: [{ id: "a", label: "A", background: "red" }],
        })

        expect(items).toEqual([])
    })
})
